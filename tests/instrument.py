"""The tests of the instrument open it like a visitor who has chosen it: with the camera remembered.

A new visitor gets the calm view (dist/front.js), where the header, the rails and the deck are one button away.
Import this module before a browser starts. A test of the calm view sets localStorage.lumenFront itself.
"""
from playwright.sync_api import Browser

REMEMBER = "try{if(!localStorage.lumenFront)localStorage.lumenFront='camera'}catch{}"
_context, _page = Browser.new_context, Browser.new_page


def new_context(self, *args, **kwargs):
    context = _context(self, *args, **kwargs)
    context.add_init_script(REMEMBER)
    return context


def new_page(self, *args, **kwargs):
    page = _page(self, *args, **kwargs)
    page.add_init_script(REMEMBER)
    return page


Browser.new_context, Browser.new_page = new_context, new_page
