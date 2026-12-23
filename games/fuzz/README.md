# fuzz

Feeds broken input to everything in the engine that reads a file or text, and to every `describe`.
Samples are real ones; mutations are chosen by a seed, so any failure can be made again.

    tools/blood test games/fuzz               # a few hundred per parser
    node tools/fuzz.mjs                       # 100,000 for every target; hours
    node tools/fuzz.mjs seq/ 5000             # targets whose name holds "seq/"
    build/fuzz-run try seq/script FILE        # one input again

A target fails when it traps, hangs, needs more than 4 GB, takes far more time for four times the text, refuses with a
sentence that is empty or endless, or gives something that prints and reads back differently. The driver shortens what
trapped and keeps it in `build/fuzz/`.

A new parser needs three lines in the file of its group (`assets`, `scenes`, `lands`, `forms`, `minds`, `worlds`, `machines`): its
name in the list, its samples in `*_samples`, and in `*_call` a use of the result that ends in `""`, `told(error)` for a
refusal, or what is wrong. Use the result, not only the parser: most defects sit in the code that trusts it.
