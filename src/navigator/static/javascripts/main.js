'use strict'

/**
 * Fomrat the epoch time into a gregorian format
 * @param {string} epochTime the time in epoch format
 * @param {int} adjustment an adjustment
 * @returns the time in gregorian frmat (Australia/Sydney timezone)
 */
function formatTime(epochTime, adjustment = 1) {
    const date = new Date(epochTime * adjustment);

    date.toLocaleString('en-AU', { timeZone: 'Australia/Sydney' });

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');

    return `${year}-${month}-${day} ${hours}:${minutes}`;

}

/**
 * Enable all the buttons of a particular class
 * @param {string} className the class name (must be used with buttons)
 * @param {boolean} enable 'true' enable the buttons of that class
 */
function enable(className, enable = true) {

    for (var button of document.getElementsByClassName(className)) {
        button.disabled = !enable;
    }

}

/**
 * Display an error message dialog
 * @param {string} message the message to show in the dialog
 */
function showError(message) {

    document.getElementById("error-message").innerHTML = message;
    document.getElementById("error-dialog").showModal();

}

/**
 * Add a row to a nominated table ensures uniqueness
 * @param {string} elementId the table identifier
 * @param {string} value the value to identifer
 * @param {string} callback the callback function
 * @param {string[]} args the callback arguments
 */
function addRow(elementId, value, callback, args = []) {
    var table = document.getElementById(elementId);
    var item = -1;

    exit: for (var iRow = 0, row; row = table.rows[iRow]; iRow++) {

        for (var iCell = 0, col; col = row.cells[iCell]; iCell++) {

            if (value.trim() == col.innerText.trim()) {
                item = iRow;
                break exit;
            }
        }
    }

    var params = ""

    for (var arg of args) {

        params += params.length == 0 ? `'${arg}'` : `, '${arg}'`

    }

    if (item == -1) {
        var row = table.insertRow();

        row.setAttribute("onclick", `${callback}(${params})`, 0);

        var cell = row.insertCell();

        cell.className = "result-table-item";
        cell.style.textWrap = "nowrap";
        cell.style.whiteSpace = "nowrap";
        cell.innerHTML = value;

    }

}

/**
 * Delete a row from a nominated table
 * @param {string} elementId the table identifier
 * @param {string} value the value to identifer
 */
function deleteRow(elementId, value) {
    var table = document.getElementById(elementId);

    var item = -1;

    exit: for (var iRow = 0, row; row = table.rows[iRow]; iRow++) {

        for (var iCell = 0, col; col = row.cells[iCell]; iCell++) {

            if (value.trim() == col.innerText.trim()) {
                item = iRow;
                break exit;
            }
        }
    }

    if (item != -1) {
        table.deleteRow(item);
    }
}

/**
 * Setup the various tag tables
 * @param {string} container the name of the container - "bookmarks" or "history"
 * @param {elementId} the table identifier
 */
function setup(container, elementId) {
    var tagStorage = window.localStorage.getItem(`navigator:${container}`);
    var tags = tagStorage != null ? JSON.parse(tagStorage) : [];

    for (var tag in tags) {
        addRow(elementId, tags[tag].key, 'window.retrieve', [tags[tag].key, document.getElementById("datalake-table").value]);
    }

}

/**
 * Add a value to the local storage and table
 * @param {string} container the name of the container - "bookmarks" or "history"
 * @param {string} elementId the table identifier
 * @param {string} value the value to add
 */
function update(container, elementId, value) {

    var keyStorage = window.localStorage.getItem(`navigator:${container}`);
    var keys = keyStorage != null ? JSON.parse(keyStorage) : [];

    var found = false;

    exit: for (var key in keys) {

        if (keys[key].key == value) {
            found = true;
            break exit;
        }

    }

    if (!found) {

        keys.push({
            "key": value
        });

        window.localStorage.setItem(`navigator:${container}`, JSON.stringify(keys));

        addRow(elementId, value, 'window.retrieve', [value, document.getElementById("datalake-table").value]);

    }

}

/**
 * Remove a value to the local storage and table
 * @param {string} container the name of the container - "bookmarks" or "history"
 * @param {string} elementId the table identifier
 * @param {string} value the value to remove from the table
 */
function remove(container, elementId, value) {
    var containerStorage = window.localStorage.getItem(`navigator:${container}`);
    var entries = containerStorage != null ? JSON.parse(containerStorage) : [];
    var filteredEntries = entries.filter(item => item !== value);

    window.localStorage.setItem(`navigator:${container}`, JSON.stringify(filteredEntries));

    deleteRow(elementId, value);

}

/**
 * Filter the values in a table
 * @param {string} elementId the table identifier
 * @param {string} entries an array of keys
 * @param {string} value the value to add
 */
function filter(elementId, entries, filter) {

    var table = document.getElementById(elementId);

    table.innerHTML = "";

    for (var entry of entries) {

        if (entry['key'].toLowerCase().indexOf(filter.toLowerCase()) != -1) {
            var row = table.insertRow();

            row.setAttribute("onclick", `window.select('${entry['key']}, ` +
                `'${document.getElementById("datalake-table").value}'`);

            var cell = row.insertCell();

            cell.className = "result-table-item";
            cell.style.textWrap = "nowrap";
            cell.style.whiteSpace = "nowrap";

            cell.innerHTML = entry['key'];

        }

    }

}

/**
 * 
 * @param {string} request Request Identifier 
 * @param {*} creationTime The request's creation time
 * @param {*} selected 'true' - false otherwise
 */
function addSnapshot(request, creationTime, selected) {
    var stringUtils = new StringUtils();
    var template = document.getElementById("snapshot-version").text;

    stringUtils.append(template, 'request-timeline',
        {
            "time": formatTime(creationTime),
            "request": request,
            "class": (selected) ? "container-selected" : "container-unselected"
        });

}

/**
 * Perform an action (generally - retrieve the cotrol record)
 * @param {string} action the action to perform
 */
async function command(action) {
    try {

        document.getElementById("wait-dialog").showModal();

        var message = new Message();

        var response = await message.command(
            document.getElementById("datalake-url").value,
            document.getElementById("datalake-namespace").value,
            document.getElementById("datalake-userid").value,
            document.getElementById("datalake-password").value,
            document.getElementById("identity-url").value,
            document.getElementById("identity-userid").value,
            document.getElementById("identity-password").value,
            document.getElementById("identity-client").value,
            document.getElementById("identity-secret").value,
            action);

        document.getElementById("wait-dialog").close();

        document.getElementById("command-dialog").close();

        document.getElementById("cancel-command-dialog").style.visibility = "visible";
        document.getElementById("command-button").disabled = false;

        document.getElementById("status").innerHTML = `${document.getElementById("datalake-url").value} - connected`;

        await updateStatus();

        enable("server-action");

        document.getElementById("wait-dialog").close();
        document.getElementById("command-dialog").close();

    } catch (exception) {

        if (exception.trace) {
            console.log(exception.trace);
        } else {
            console.log(exception);
        }

        document.getElementById("wait-dialog").close();
        showError(exception.message);

    }

}
/**
 * Search for a specific records base on the provided argument
 * @param {string} argument the search argument
 * @param {string} table datalake table name
 * @param {int} limit the number of records to return
 */
async function search(argument, table, limit, offset, length) {
    try {
        document.getElementById("wait-dialog").showModal();

        document.getElementById("search-table").replaceChildren();

        var message = new Message();
        var response = await message.search(
            document.getElementById("datalake-url").value,
            document.getElementById("datalake-namespace").value,
            document.getElementById("datalake-userid").value,
            document.getElementById("datalake-password").value,
            table,
            argument, limit, offset, length,

        );

        document.getElementById("search-table").replaceChildren();

        for (var row of response["response"]) {

            if (!(['_', '$', '-'].includes(row['key']))) {

                addRow("search-table",
                    row['key'],
                    'retrieve',
                    [row['key'],
                    document.getElementById("search-index").value]);


            }

        }

        document.getElementById("wait-dialog").close();

    } catch (exception) {

        if (exception.trace) {
            console.log(exception.trace);
        } else {
            console.log(exception);
        }

        document.getElementById("wait-dialog").close();
        showError(exception.message);
    }

}

/**
 * Select the selected request's summary and history
 * @param {string} request the request identifier
 * @param {string} index the selected index
 */
async function select(request, index) {

    if (index.trim() == document.getElementById("datalake-table").value) {
        var cells = await display(request);

        document.getElementById('request-timeline').replaceChildren();

        addSnapshot(request, cells["json:summary"]["creationTime"], true);

        enable("timeline-select", false);

    } else {
        document.getElementById("snapshots-offset").value = 0;
        document.getElementById("snapshots-length").value = 50;

        window.selection = request;
        window.index = index;

        await snapshots();

    }

}

/**
 * Select the selected users/date history from an index
 */
async function snapshots() {

    var offset = document.getElementById("snapshots-offset").value;
    var length = document.getElementById("snapshots-length").value;

    try {
        document.getElementById("wait-dialog").showModal();

        var message = new Message();
        var response = await message.search(
            document.getElementById("datalake-url").value,
            document.getElementById("datalake-namespace").value,
            document.getElementById("datalake-userid").value,
            document.getElementById("datalake-password").value,
            window.index,
            `${window.selection}*`,
            1,
            offset, length
        );

        window.response = response["response"];

        var rows = {}

        var request = null;
    
        for (var row of window.response) {
            for (var cell of row["cells"]) {
                var entry = cell["col"].split("-", 2)

                if (request == null) {
                    await display(entry[1]);
                    document.getElementById('request-timeline').replaceChildren();
                    addSnapshot(entry[1], entry[0].split(":")[1], true);
                } else {
                    addSnapshot(entry[1], entry[0].split(":")[1], false);
                }

                request = entry[1];

            }

        }

        enable("timeline-select", true);

        document.getElementById("wait-dialog").close();

    } catch (exception) {

        if (exception.trace) {
            console.log(exception.trace);
        } else {
            console.log(exception);
        }

        document.getElementById("wait-dialog").close();
        showError(exception.message);
    }

}

/**
 * Display the selected request's summary and history
 * @param {string} request the request identifier
 * @return {object} the cells from the data lake row
 */
async function display(request) {

    try {
        document.getElementById("wait-dialog").showModal();
        var cells = {};

        window.request = request;
        var message = new Message();
        var response = await message.search(
            document.getElementById("datalake-url").value,
            document.getElementById("datalake-namespace").value,
            document.getElementById("datalake-userid").value,
            document.getElementById("datalake-password").value,
            document.getElementById("datalake-table").value,
            request,
            1, 0, 2
        );

        document.getElementById("json:summary").replaceChildren();
        document.getElementById("json:history").replaceChildren();

        for (var cell of response["response"][0]["cells"]) {

            cells[cell["col"]] = JSON.parse(cell["val"]);

            document.getElementById(cell["col"]).appendChild(renderjson(JSON.parse(cell["val"])));
        }

        addRow("history-table", request, 'window.retrieve', [request,
            document.getElementById('datalake-table').value]);

        document.getElementById("request-view").style.visibility = "visible";
        document.getElementById("wait-dialog").close();

        return cells;

    } catch (exception) {

        if (exception.trace) {
            console.log(exception.trace);
        } else {
            console.log(exception);
        }

        document.getElementById("wait-dialog").close();
        showError(exception.message);

    }

}

/**
 * Retrieve the record before selecting the record
 * @param {string} request the request identifier
 * @param {string} index the selected index
 */
async function retrieve(request, index) {

    await select(request, index);

}


/**
 * Retrieve the record before selecting the record
 * @param {string} request the request identifier
 */
async function show(request) {

    for (var element of document.getElementsByClassName("container-selected")) {
        element.className = "container-unselected";
    }

    await display(request);

    document.getElementById(`snapshot-${request}`).className = "container-selected";

}

/**
 * Respond to the Document 'ready' event
 */
window.onload = async function () {

    document.getElementById("ok-connect-dialog").addEventListener('click', async (e) => {
        var stringUtils = new StringUtils();
        var searchIndex = document.getElementById("search-index");

        document.getElementById("wait-dialog").showModal();

        try {
            var message = new Message();

            var response = await message.status(
                document.getElementById("datalake-url").value,
                document.getElementById("datalake-namespace").value,
                document.getElementById("datalake-userid").value,
                document.getElementById("datalake-password").value,
                document.getElementById("datalake-table").value);

            searchIndex.add(new Option("", document.getElementById("datalake-table").value));

            for (var column of response["response"]) {


                if (column["col"] == "json:indexes") {
                    var indexes = JSON.parse(column["val"]);

                    for (var index of indexes) {

                        searchIndex.add(new Option(stringUtils.capitalize(index["label"]), index["index"]))

                    }

                }

            }

            setup('bookmarks', 'bookmarks-table');

            document.getElementById("connect-dialog").close();
            document.getElementById("wait-dialog").close();

            document.getElementById("status").innerHTML = `${document.getElementById("datalake-url").value}:` +
                `${document.getElementById("datalake-table").value} - connected`;

            document.getElementById("cancel-connect-dialog").disabled = false;

        } catch (exception) {

            if (exception.trace) {
                console.log(exception.trace);
            } else {
                console.log(exception);
            }

            document.getElementById("wait-dialog").close();
            showError(exception.message);

        }

    });

    document.getElementById("cancel-connect-dialog").addEventListener('click', async (e) => {

        document.getElementById("connect-dialog").close();

    });

    document.getElementById("connect-button").addEventListener('click', async (e) => {

        document.getElementById("connect-dialog").showModal()

    });

    document.getElementById("info-button").addEventListener('click', async (e) => {

        try {
            document.getElementById("wait-dialog").showModal();

            var message = new Message();

            var response = await message.status(
                document.getElementById("datalake-url").value,
                document.getElementById("datalake-namespace").value,
                document.getElementById("datalake-userid").value,
                document.getElementById("datalake-password").value,
                document.getElementById("datalake-table").value);

            for (var column of response["response"]) {

                if (column["col"] == "json:control") {
                    var tokens = JSON.parse(column["val"]);
                    document.getElementById("token-view").replaceChildren();
                    document.getElementById("token-view").appendChild(renderjson(tokens));

                } else if (column["col"] == "json:indexes") {
                    var indexes = JSON.parse(column["val"]);

                    document.getElementById("indexes-view").replaceChildren();
                    document.getElementById("indexes-view").appendChild(renderjson(indexes));

                } else if (column["col"] == "json:checkpoint") {
                    var checkpoint = JSON.parse(column["val"]);

                    if (checkpoint["time"] != 0) {
                        checkpoint["converted"] = formatTime(checkpoint["time"]);
                    }

                    document.getElementById("checkpoint-view").replaceChildren();
                    document.getElementById("checkpoint-view").appendChild(renderjson(checkpoint));

                }

            }

            document.getElementById("wait-dialog").close();
            document.getElementById("info-dialog").showModal();

        } catch (exception) {

            if (exception.trace) {
                console.log(exception.trace);
            } else {
                console.log(exception);
            }

            document.getElementById("wait-dialog").close();
            showError(exception.message);

        }

    });

    document.getElementById("search-button").addEventListener('click', async (e) => {
        document.getElementById("wait-dialog").showModal();

        await search(
            document.getElementById("search-argument").value,
            document.getElementById("search-index").value,
            document.getElementById("search-limit").value,
            0,
            2
        );

    });

    document.getElementById("close-info-dialog").addEventListener('click', async (e) => {

        document.getElementById("info-dialog").close();

    });

    document.getElementById("connect-dialog").addEventListener('input', function (event) {

        try {
            const container = document.getElementById('connect-dialog');
            const fields = container.querySelectorAll('input, select, textarea');

            var enabled = Array.from(fields).every(field => field.checkValidity());

            for (var button of document.getElementsByClassName('navigator-action')) {
                button.disabled = !enabled;
            }

        } catch (exception) {
            showError(exception.message);
        }

    });

    document.getElementById(`bookmark-button`).addEventListener('click', async function (event) {

        update("bookmarks", "bookmarks-table", window.request)

    });

    document.getElementById(`unbookmark-button`).addEventListener('click', async function (event) {

        remove("bookmarks", "bookmarks-table", window.request);

    });

    document.getElementById(`download-button`).addEventListener('click', async function (event) {
        var message = new Message();

        var requestInfo = {}

        var response = await message.search(
            document.getElementById("datalake-url").value,
            document.getElementById("datalake-namespace").value,
            document.getElementById("datalake-userid").value,
            document.getElementById("datalake-password").value,
            document.getElementById("datalake-table").value,
            window.request,
            1, 0, 2
        );

         for (var cell of response["response"][0]["cells"]) {

            requestInfo[cell["col"].replace("json:", "")] = JSON.parse(cell["val"]);

        }

        const blob = new Blob([JSON.stringify(requestInfo)], { type: 'application/json;charset=utf-8;' });
        const link = document.createElement('a');

        link.href = URL.createObjectURL(blob);
        link.setAttribute('download', `${window.request}.json`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

    });

    document.getElementById(`filter-bookmarks-button`).addEventListener('click', async (e) => {

        var bookmarkStorage = window.localStorage.getItem(`navigator:bookmarks`);

        filter("bookmarks-table",
            bookmarkStorage != null ? JSON.parse(bookmarkStorage) : [],
            document.getElementById("filter-bookmarks").value);

    });

    document.getElementById(`filter-history-button`).addEventListener('click', async (e) => {

        filter("history-table", window.requests, document.getElementById("filter-bookmarks").value);

    });

    document.getElementById(`clear-bookmarks-button`).addEventListener('click', async (e) => {

        window.localStorage.removeItem(`navigator:bookmarks`);

        document.getElementById(`bookmarks-table`).innerHTML = "";

    });

    document.getElementById(`clear-history-button`).addEventListener('click', async (e) => {

        window.history = [];
        document.getElementById(`history-table`).innerHTML = "";

    });

    document.getElementById(`snapshots-button`).addEventListener('click', async (e) => {

        await snapshots();

    });

    document.getElementById('search-limit').addEventListener('input', function (event) {

        document.getElementById('search-limit-value').textContent = event.target.value;
   
    });
    
    renderjson.setShowToLevel(3);

    window.rows = {};
    window.requests = [];

    window.select = select;
    window.retrieve = retrieve;
    window.show = show;

    activateTabs('info-tabs', 'summary-panel', 'info-tab1');
    activateTabs('connection-tabs', 'datalake-panel', 'connection-tab1');
    activateTabs('request-tabs', 'request-summary-panel', 'request-tab1');
    activateTabs('action-tabs', 'search-panel', 'action-tab1');

    document.getElementById("connect-dialog").showModal();

}
