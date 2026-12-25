"""Run the offline numerical tests from the repository root.

python3 tests/check-build.py /tmp/lumen-check [--native] [--device] [--extended]
The default runs the Node tests. --native adds the C optical references.
--device needs DAWN_MODULE. tests/hardware.py runs those cases in Chrome.
Use --extended for the full material, facade and motion sweeps and the
additional grazing incidence cases. The output directory stores the
command, log, elapsed time and result of every case.
"""
import argparse
import json
import os
from pathlib import Path
import shlex
import subprocess
from tempfile import TemporaryDirectory
from time import monotonic

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument('output', type=Path)
cli.add_argument('--native', action='store_true')
cli.add_argument('--device', action='store_true')
cli.add_argument('--extended', action='store_true')
cli.add_argument('--only', nargs='+', help='test names without file extensions')
opts = cli.parse_args()
target = opts.output.resolve()
target.mkdir(parents=True, exist_ok=True)
env = dict(os.environ)
results = []
selected = set(opts.only or [])
sources = Path('tests')
if not (sources.is_dir() and Path('dist/lens.wasm').is_file()):
    cli.error('Run from the built repository root')
if opts.device and not env.get('DAWN_MODULE'):
    cli.error('Set DAWN_MODULE or use tests/hardware.py in a browser')
# Helper modules, media producers, data pipes and timing-only runs have
# their own inputs or outputs. Never count an import as a passed test.
helpers = {'take', 'journey-film', 'wing-sweep', 'seattle', 'node-room', 'grove',
           'benchmark', 'ground-bvh-benchmark', 'walk-benchmark',
           'wet-cost', 'window-candidates'}
device = {'dawn', 'device-parity', 'eclipse', 'first-visit', 'frames', 'gleam', 'gpu-memory', 'guide-grid',
          'kept', 'slide-frames', 'tracked-frames', 'world-frames'}
scripts = [p for p in sorted(sources.glob('*.mjs')) if not p.stem.endswith('-fixture')
           and p.stem not in helpers and (opts.device or p.stem not in device)]
programs = sorted(sources.glob('*.c')) if opts.native else []
if opts.native and opts.extended:
    programs.extend(sources/'reference'/name for name in ('air.c', 'sea.c', 'traversal.c', 'waterline.c'))
missing = selected.difference(p.stem for p in scripts + programs)
if missing:
    cli.error('Unknown or disabled tests (check --native and --device): ' + ', '.join(sorted(missing)))

def run(name, command, input_data=None):
    begin = monotonic()
    with (target / (name+'.txt')).open('wb') as log:
        result = subprocess.run(command, env=env, stdout=log, stderr=subprocess.STDOUT, input=input_data)
    row = dict(name=name, command=shlex.join(map(str, command)), code=result.returncode,
               seconds=round(monotonic()-begin, 3))
    results.append(row)
    print(name, result.returncode, row['seconds'], flush=True)
    (target / 'report.json').write_text(json.dumps(results, indent=2)+'\n')
    return result.returncode == 0

for path in scripts:
    name = path.stem
    if selected and name not in selected:
        continue
    command = ['node', path]
    # The fine footprint sweeps cover different fields from the default
    # cases. Always keep the optical handoff and femtometre endpoints.
    if opts.extended and name in {'facades', 'motion-grid'}:
        command = ['env', 'SWEEP=1', 'FULL=1', *command]
    if opts.extended and name == 'waterfront-track':
        command.append(target/'waterfront-poses.json')
    run(name, command)
    if opts.extended and name == 'filtered-film':
        folder = target/'footprint'
        folder.mkdir(exist_ok=True)
        run(name+'.sweep', ['env', 'SWEEP=1', 'SAVE='+str(folder), *command])
    if opts.extended and name == 'section-film':
        for i, material in enumerate(['cellulose', 'protein', 'silica', 'water', 'chitin', 'gold', 'chromium', 'iron', 'copper', 'calcite', 'gypsum', 'aluminium',
                                      'zinc', 'titanium', 'hematite', 'rutile', 'silicon', 'polyethylene', 'bitumen', 'nickel', 'silver', 'lead']):
            run(name+'.'+material, ['env', 'SWEEP=1', 'MATERIAL='+str(i), *command])
if opts.native:
    with TemporaryDirectory() as temp:
        for path in programs:
            name = path.stem
            if selected and name not in selected:
                continue
            binary = Path(temp) / name
            if not run(name+'.cc', shlex.split(env.get('CC','cc'))+['-O2','-UNDEBUG',path,'-lm','-o',binary]):
                continue
            data = None
            if name in {'window-candidates', 'window-power'}:
                command = ['node','tests/window-candidates.mjs']
                if name == 'window-power':
                    command.append('--pair')
                data = subprocess.check_output(command, env=env)
            if name == 'wet-count':
                data = subprocess.check_output(['node','tests/wet-cost.mjs','--packet'],env=env)
            flags = {'window-flux':['--require-direct']}
            if name == 'waterline':
                data = subprocess.check_output(['node','tests/reference/waterline.mjs'], env=env)
                flags[name] = ['--check']
            if name in {'air', 'sea'}:
                data = (sources/'reference'/(name+'.txt')).read_bytes()
                flags[name] = ['--check']
            if name == 'traversal':
                data = subprocess.check_output(['node','tests/reference/traversal.mjs','383','432','475'], env=env)
                flags[name] = ['--check']
            if opts.extended:
                flags['window-inverse'] = ['--wide']
            run(name+'.native', [binary, *flags.get(name,[])], data)
            if name == 'wet-count':
                shade = subprocess.check_output(['node','tests/wet-cost.mjs','--packet','--shade'], env=env)
                run(name+'.shade.native', [binary,'--shade'], shade)
            # --require-warp has an early return. Run both tests even when
            # the default aperture integral has failed.
            if name == 'window-sectors':
                run(name+'.warp.native', [binary, '--require-warp'])
if not results:
    cli.error('No matching tests')
failed = [r['name'] for r in results if r['code']]
checks = sum(not r['name'].endswith('.cc') for r in results)
print(checks, 'tests,', len(failed), 'failures', *failed, flush=True)
raise SystemExit(bool(failed))
