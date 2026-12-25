### Fixed
- Safari 26.2 on a page that may share memory: a game no longer loads both its files, the one for several threads and the one for one. A packed game asks first which it can run, so its loading bar covers all that is loaded.
- A browser whose graphics card never answers no longer keeps a game from starting for ever: after ten seconds it is shown without WebGPU. A worker that starts and does not get ready is given up as well.
- Phones: the first tap on a game wakes its sound. Browsers count the lift of a finger, and only the touch was heard.
