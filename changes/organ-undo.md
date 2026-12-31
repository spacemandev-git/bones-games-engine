### Fixed
- `tools/bones organ undo`: what it needs is safely on the disk before a file is changed. After a power cut in the middle of a change, the copy it keeps could be torn.
