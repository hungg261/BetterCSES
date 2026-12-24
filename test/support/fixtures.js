// HTML fixtures modelled on the markup cses.fi serves.
// The list and task pages follow the live, logged-out pages (including the unclosed <li>
// elements); the logged-in submit page is modelled on the selectors the extension relies on.

export const REMOTE_TAGS = {
    1068: ["implementation"],
    1083: ["implementation", "math"],
    1069: ["strings", "implementation"],
    1621: ["sortings"],
    1084: ["sortings", "two pointers", "greedy"],
};
export const LOCAL_TAGS = { 1068: ["local tag"], 1083: ["local tag", "math"] };
export const REMOTE_TIPS = { 1083: ["Use the sum formula.", "Use <long long>."] };
export const LOCAL_TIPS = { 1083: ["Local tip."] };

/** Numbers are chosen so that the default, solvers and AC-rate orders all differ. */
export const TOPICS = [
    {
        name: "Introductory Problems",
        tasks: [
            [1068, "Weird Algorithm", "100 / 400", "full"],
            [1083, "Missing Number", "300 / 600", "zero"],
            [1069, "Repetitions", "200 / 210", ""],
            [1094, "Increasing Array", "50 / 100", "partial"],
        ],
    },
    {
        name: "Sorting and Searching",
        tasks: [
            [1621, "Distinct Numbers", "1,000 / 1,001", "full"],
            [1084, "Apartments", "900 / 2,000", ""],
            [9999, "No Tags Yet", "5,000 / 5,100", ""],
        ],
    },
];

// The two theme stylesheets every page links, in their light-mode state.
const THEME_LINKS =
    '<link rel="stylesheet " type="text/css" href="/cses.css?1" id="styles">' +
    '<link rel="stylesheet alternate" type="text/css" href="/cses-dark.css?1" id="styles-dark">';

const page = (title, body) =>
    `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${title}</title>${THEME_LINKS}</head>` +
    `<body class="with-sidebar norm-width">${body}</body></html>`;

const taskItem = ([id, name, detail, score]) =>
    `<li class="task"><a href="/problemset/task/${id}">${name}</a><span class="detail">${detail}</span> ` +
    `<span class="task-score icon ${score}"></span>`;

/** @param {{ topics?: typeof TOPICS, scores?: boolean }} [options] */
export const listPage = ({ topics = TOPICS, scores = true } = {}) => {
    const sections = topics
        .map(({ name, tasks }) => {
            const items = tasks.map((task) => taskItem(scores ? task : [...task.slice(0, 3), ""]));
            return `<h2>${name}</h2><ul class="task-list">${items.join("")}</ul>`;
        })
        .join("");
    return page(
        "CSES - CSES Problem Set - Tasks",
        `<div class="skeleton"><div class="navigation"><div class="title-block"><h1>CSES Problem Set</h1>
<ul class="nav"><li><a href="/problemset/list">Tasks</a></li><li><a href="/problemset/stats">Statistics</a></li></ul></div></div>
<div class="content-wrapper"><div class="content">
<h2>General</h2><ul class="task-list"><li class="text"><a href="/problemset/text/2433">Introduction</a></ul>${sections}
<table></table>
</div></div></div>`
    );
};

const SIDEBAR_TASKS = [
    [1068, "Weird Algorithm"],
    [1083, "Missing Number"],
    [1069, "Repetitions"],
];

const sidebar = (currentId) => {
    const links = SIDEBAR_TASKS.map(
        ([id, name]) =>
            `<a ${id === currentId ? 'class="current" ' : ""}href="/problemset/task/${id}">${name}` +
            `<span class="task-score icon "></span></a>`
    ).join("");
    return `<div class="nav sidebar"><h4>Introductory Problems</h4>${links}<hr><h4>Your submissions</h4></div>`;
};

const problemFrame = (id, content, sidebarHtml) =>
    page(
        "CSES - Missing Number",
        `<div class="skeleton"><div class="navigation"><div class="title-block">
<h3><a href="/problemset/list/">CSES Problem Set</a></h3><h1>Missing Number</h1>
<ul class="nav"><li><a href="/problemset/task/${id}/" class="current">Task</a></li><li><a href="/problemset/submit/${id}/">Submit</a></li></ul>
</div></div><div class="content-wrapper"><div class="content">${content}</div>${sidebarHtml}</div></div>`
    );

export const STATEMENT = `<ul class="task-constraints"><li><b>Time limit:</b> 1.00 s</li><li><b>Memory limit:</b> 512 MB</li></ul>
<div class="md">Loose <b>bold</b> intro.<p>You are given all numbers <span class="math math-inline">1,2,\\ldots,n</span> except one.</p>
<h1 id="input">Input</h1>
<p>The first line contains <code>n</code>.</p>
<h1 id="example">Example</h1>
<p>Input:</p>
<pre>5
2 3 1 5
</pre>
<p>Output:</p>
<pre>4
</pre>
<p>Another block</p>
<pre>raw data</pre></div>`;

export const taskPage = ({ id = 1083, content = STATEMENT, withSidebar = true } = {}) =>
    problemFrame(id, content, withSidebar ? sidebar(id) : "");

/** The form as the submit-page features find it, with its Option list already filled in. */
export const submitForm = `<form method="post" enctype="multipart/form-data" action="/course/send.php">
<input type="hidden" name="csrf_token" value="token-123">
<input type="hidden" name="task" value="1083">
<p>File: <input type="file" name="file"></p>
<p>Language: <select name="lang" id="lang"><option value="C++" selected>C++</option><option value="Python3">Python3</option></select></p>
<p>Option: <select name="option" id="option"><option value="C++17" selected>C++17</option><option value="C++20">C++20</option></select></p>
<input type="hidden" name="type" value="course">
<input type="hidden" name="target" value="problemset">
<input type="submit" value="Submit">
</form>`;

export const submitPage = ({ id = 1083, content = submitForm } = {}) => problemFrame(id, content, sidebar(id));

// The submit form as the server sends it, which is what Quick Submit reads: no language is chosen
// and the Option list is empty until the page's own script fills it in. The two literals are those of
// a real page; checkSelects does what CSES's function of that name does.
const serverSubmitForm = (id) => `<form action="/course/send.php" method="post" enctype="multipart/form-data">
<input type="hidden" name="csrf_token" value="token-123">
<script>
var type = [];
type[${id}] = 0
var options = {"C++":["C++11","C++17","C++20","C++23"],"Python2":["CPython2","PyPy2"],"Python3":["CPython3","PyPy3"],"Rust":[2018,2021]}
var defaults = {"C++":"C++20","Python2":"PyPy2","Python3":"PyPy3","Rust":"2021"}
var task = ${id}
var optionsPopulated = null;
function checkSelects() {
    var option = document.getElementById("option");
    var lang = document.getElementById("lang");
    var optionInput = document.getElementById("optionInput");
    if (lang.value in options) {
        if (optionsPopulated != lang.value) {
            option.innerHTML = "";
            options[lang.value].forEach(function (name) { option.add(new Option(name)); });
            option.value = defaults[lang.value];
            optionsPopulated = lang.value;
        }
        optionInput.style.removeProperty("display");
        option.disabled = false;
    } else {
        optionInput.style.display = "none";
        option.disabled = true;
    }
}
window.addEventListener("load", function () {
    checkSelects();
    document.getElementById("lang").addEventListener("change", checkSelects);
}, false);
</script>
<p>Task: Missing Number<input type="hidden" name="task" value="${id}"></p>
<p>Code: <input type="file" name="file"></p>
<p>Language: <select name="lang" id="lang"><option value="">?</option>${["Assembly", "C", "C++", "Haskell", "Java", "Node.js", "Pascal", "Python3", "Ruby", "Rust", "Scala"]
    .map((name) => `<option value="${name}">${name}</option>`)
    .join("")}</select>
<span id="optionInput" style="display: none;">Option: <select name="option" id="option"></select></span></p>
<p><input type="submit" value="Submit"></p>
<input type="hidden" name="type" value="course">
<input type="hidden" name="target" value="problemset">
</form>
<script>checkSelects();</script>`;

export const serverSubmitPage = ({ id = 1083 } = {}) => problemFrame(id, serverSubmitForm(id), sidebar(id));

export const resultPage = ({ actionBar = true, code = true } = {}) =>
    page(
        "CSES - Result",
        `<div class="skeleton"><div class="content-wrapper"><div class="content">
<h3>Submission details</h3>
${actionBar ? '<ul class="nav"><li><a href="#">Share code</a></li></ul>' : ""}
${code ? '<pre class="prettyprint">#include &lt;iostream&gt;\nint main() {}\n</pre>' : "<p>No code</p>"}
</div></div></div>`
    );
