import {env} from "cloudflare:workers";
import {getChatGPTUser,chatGPTSignInPath} from "../../chatgpt-auth";
import {handleDaily} from "./daily";
export const dynamic="force-dynamic";
async function serve(request:Request){
 const user=await getChatGPTUser();
 return handleDaily(request,env.DB,user?.userId||null,chatGPTSignInPath("/?daily=1&review=1"));
}
export {serve as GET,serve as POST,serve as DELETE};
