[Lee esta página en español](README.md)

# Google Cloud Data Engineer Fieldnotes

A web site to study, in Spanish or English, for the Professional Data Engineer exam of Google Cloud. It is not official and Google does not endorse it.

**[Open the site](https://svn11x.github.io/GCP_Data_Engineer_Fieldnotes/)**

![The home page of the site in Spanish, with buttons to start from the beginning, review or take a diagnostic.](docs/images/capture-site.en.svg)

## The idea in one minute

You want to take that exam and do not know where to start. The documentation of Google Cloud is very long and written mostly for people who already know the subject.

1. **🧭 Choose.** You start from the beginning, do a fast review or take a diagnostic of 10 questions.
2. **📖 Read.** There are 52 short lessons, each with a situation and the idea worth remembering.
3. **✍️ Practice.** You answer questions and set up a timed rehearsal exam.
4. **🔁 Return.** The browser saves your progress so you continue where you left off.

## Words you will find

| Word | What it means |
| --- | --- |
| Certification | An exam that gives a title about a subject. |
| Google Cloud | The computers and programs that Google rents over the internet. |
| SQL | The language to ask questions to a database. |
| Glossary | A list of words with their meaning. |
| Terminal | The window where you give orders with text. |

## Quick start

To study, just [open the site](https://svn11x.github.io/GCP_Data_Engineer_Fieldnotes/). It does not ask you to create an account.

To try changes on your computer you need [Git](https://git-scm.com/downloads) and [Node.js](https://nodejs.org/) 22 or later, the program that builds the site. Type this in a terminal:

```bash
git clone https://github.com/SVN11X/GCP_Data_Engineer_Fieldnotes
cd GCP_Data_Engineer_Fieldnotes
npm ci
npm run build
npm run preview
```

The last line shows in the terminal the address you must open in the browser.

## One step further: what happens inside

![The content is kept in files, a program checks it and builds the pages, and the site is published to study in the browser.](docs/images/how-it-works.en.svg)

The content is kept in files, a program checks it and builds the pages, and the site is published for free on GitHub Pages. There is no server of its own behind it. Besides the lessons there are labs to do in your own Google Cloud account, service cards and a glossary of 466 terms.

## Go deeper

These documents are in English, except the installation guide.

| If you want to | Read |
| --- | --- |
| See everything it has and its rules | [Reference](docs/reference.md) |
| Understand the code | [How it works](docs/how-it-works.md) |
| Know how the content is checked | [Knowledge review](docs/knowledge-review.md) |
| See the credits | [Credits](docs/credits.md) |
| Apply an earlier delivery | [Installation](docs/installation.md) |

## Contributing

Open an [issue](https://github.com/SVN11X/GCP_Data_Engineer_Fieldnotes/issues), a public note to report an error or propose a change.

## License

The code uses the [MIT](LICENSE) license. The original content of the site uses [CC BY 4.0](LICENSES/CC-BY-4.0.txt), which allows reusing it if you give credit. The 349 imported questions, their translation and their 25 images are not covered by those licenses. Neither are the brands and documentation of Google.
