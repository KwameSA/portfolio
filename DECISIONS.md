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

## Each filter on the Work page is a link

A filter opens work.html with the kind of work in its address, and the page draws the matching cards. The browser then handles Back, sharing a filtered page and opening one in a new tab. Buttons that hide cards in place were tried beside it. They were quicker, but the drawing code took 22 lines against 8, because it had to record each filter in the browser's history. The cost is that the page loads again on each filter, which took about a third of a second on a slow connection.

An address with an unknown kind shows every project, because a visitor can do nothing about a wrong link.

## The Work page shows a small copy of each project's first picture

images/thumbnails holds one picture per project, named by its id, 720 by 405 pixels. The whole screenshot is kept and the empty space takes the colour of its edge, so no diagram is cut. With the full screenshots, the first view loaded 2.7 MB in a trial and took about 15 seconds on a slow connection, against 0.4 MB and 3 seconds with small copies. The cost is one more picture to make for each new project. The test fails when one is missing, but it cannot tell when a copy no longer matches its screenshot.

## A project page shows one large screenshot that the buttons change

project.html draws the project named in its address, and the buttons and small pictures swap one large picture. A row of all the screenshots that slides sideways was tried beside it on four projects. That row could be swiped and showed the next screenshot in about 0.2 seconds on a slow connection, against 0.5 to 1.2 seconds, but the page loaded 374 to 836 KB against 212 to 455 KB. The cost is that a swipe does nothing on a phone.

The large picture is a link to its own file, because some screenshots are over 9,000 pixels wide and the browser already knows how to zoom a picture. Going back returns to the same screenshot when the browser still holds the page in memory, and to the first one when it does not.

## Every screenshot has a small copy in images/small

The row under the large picture uses copies of 192 by 120 pixels. With the full screenshots in that row, the page took 7 to 34 seconds on a slow connection, against 2 to 3 seconds with copies. A copy sits under the same folder and file name as its screenshot, with .webp added, so changing the order of a project's screenshots cannot mix them up. The cost is one more picture to make for each new screenshot. The test fails when one is missing, but it cannot tell when a copy no longer matches its screenshot.

## The home page takes its counts and featured cards from the project data

The introduction is written in index.html, and home.js fills in the project counts and the four featured cards from loadProjects(). Writing the whole page by hand was tried beside it. The cards then appeared in 0.4 seconds on a slow connection against 0.9, and a mistake in the data file did not affect them, but every new project or changed summary meant editing two files. The cost is that a mistake in data/projects.json leaves the counts and cards empty until it is fixed. The introduction still shows.

## The home page uses two small pictures made from images/me.jpg

images/home-photo.webp is a square copy at 640 by 640 pixels. On a slow connection at phone width it arrived in 0.5 seconds, against 2.4 for the full photo. images/link-preview.jpg is the picture other sites show when someone shares the link. It holds no words, so a new job title does not make it out of date. The cost is that a new photo means making both again.
