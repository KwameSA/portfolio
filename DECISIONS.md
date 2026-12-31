# Decisions

Each entry explains a choice the code cannot explain on its own.

## The header and footer are drawn by one script that loads before the page

Every page loads site-frame.js in its head without defer or async, and the script draws the header and footer and sets the theme. The browser waits for it before drawing anything, so the page never jumps and never flashes in the wrong theme. A deferred script was tested on four pages. It pushed the page down by 76 pixels on desktop and 104 on a phone unless the header's height was also written in the CSS, which puts one fact in two places. The cost is that a slow script delays the whole page.

The script is a plain one and not a JavaScript module, because browsers refuse to load modules when a page is opened straight from disk.

## Project data is checked in the visitor's browser as well as in the test

Every page gets its projects from loadProjects() in projects.js, which checks data/projects.json before returning it. The test runs the same check, but nothing runs the tests before GitHub Pages publishes, so a forgotten test run would otherwise put a wrong value on the site with no error. The cost is that one mistake leaves the whole project list empty until it is fixed.

The check cannot see whether an image file exists, so the test does that. It compares names letter for letter, because Windows ignores capitals in file names and GitHub Pages does not.

## Each theme has its own list of colours in main.css

Dark is the default, so its list comes first and the light list replaces it when a visitor chooses light. The CSS function light-dark() would put both values on one line and drew the same pages in a trial. It needs a browser from about May 2024 or later, and when an older one was imitated in the light theme, the labels on the green buttons disappeared. The cost is that a new colour goes in both lists, and the test fails when one is missed.

A colour is named for its job because one green cannot do every job on navy. White text needs a dark green behind it, and a link on navy needs a pale one.
