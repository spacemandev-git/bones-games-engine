### Fixed
- In Safari small things could be missing for good after a game had loaded: an index buffer that many meshes share turned to zeros after it was written to again. The page now writes what is new into a fresh copy there.
