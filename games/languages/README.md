# languages

Text in every language on four pages: a greeting in 51 languages, a dialogue in six, the settings of a game in Arabic with everything turned round, and
a chat in which people write to each other in seven scripts, one of whom tries to cover the words of the others.

`BONES_PAGE=words|talk|settings|chat` opens a page, `BONES_LINE=0` to `5` the language that talks: Japanese, Arabic, Hindi, Thai, Korean, Vietnamese.

```sh
BONES_PAGE=settings tools/shot.sh languages build/settings.png
BONES_FONTS=all tools/build-web.sh languages      # with every pack, for what visitors may type
```

The words are in `words.blood`: the greetings and screens were written for Bones, the dialogue is article 1 of the Universal Declaration of Human Rights.
No native speaker has read the greetings. Without a pack or a system font, as for Japanese in a browser, the browser's own letters are used.
