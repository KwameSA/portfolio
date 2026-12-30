# Decisions

Each entry explains a choice the code cannot explain on its own.

## The header and footer are drawn by one script that loads before the page

Every page loads site-frame.js in its head without defer or async, and the script draws the header and footer and sets the theme. The browser waits for it before drawing anything, so the page never jumps and never flashes in the wrong theme. A deferred script was tested on four pages. It pushed the page down by 76 pixels on desktop and 104 on a phone unless the header's height was also written in the CSS, which puts one fact in two places. The cost is that a slow script delays the whole page.

The script is a plain one and not a JavaScript module, because browsers refuse to load modules when a page is opened straight from disk.
