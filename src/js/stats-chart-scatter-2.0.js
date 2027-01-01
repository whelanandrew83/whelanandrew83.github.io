const viewChartButton = document.querySelector("#view-chart-button");
const closeSearchButton = document.querySelector("#close-search-button");
const overlay = document.querySelector("#overlay");

const clearSelectionButton = document.querySelector("#clear-selection-button");
if (clearSelectionButton) clearSelectionButton.addEventListener('click', () => { selectedRows = []; refreshView(); updateChart(false); });

let selectionObjectTypeLabel;
if (typeof selectionObjectType !== "undefined") selectionObjectTypeLabel = selectionObjectType; else selectionObjectTypeLabel = 'player';

const updateSelectionText = () => { selectionText.innerHTML = selectedRows.length == 0 ? `No ${selectionObjectTypeLabel}s selected` : selectedRows.length == 1 ? `1 ${selectionObjectTypeLabel} selected` : `${selectedRows.length} ${selectionObjectTypeLabel}s selected` }

const selectionText = document.querySelector("#selection-text");

let showLabels = true;
const showLabelsButton = document.querySelector("#show-labels-button");
if (showLabelsButton) showLabelsButton.addEventListener('click', () => { showLabels = !showLabels; showLabelsButton.innerHTML = showLabels ? "Hide labels" : "Show labels"; updateChart(false); });

const refreshView = function () {
    // if (isTableSelect) {
    //     Reactable.toggleHideColumn(reactableId, 'Select', false)
    // }
    Reactable.setMeta(reactableId);
}

viewChartButton.addEventListener('click', () => { overlay.style.display = "block"; statDropdownX.focus(); updateChart(); });
closeSearchButton.addEventListener('click', () => { overlay.style.display = "none"; refreshView(); });
document.addEventListener('keyup', (e) => {
    if (e.code === "Escape") {
        if (document.activeElement.id === "close-search-button") {
            overlay.style.display = "none";
            refreshView();
        } else
            closeSearchButton.focus();
    }
});

const statDropdownX = document.querySelector("#stat-select-x");
const statDropdownY = document.querySelector("#stat-select-y");
const statHighlightColumn = document.querySelector("#stat-highlight-column");
const statHighlightTableColumn = document.querySelector("#stat-highlight-table-column");
const statHighlight = document.querySelector("#stat-highlight");
const statHighlightTable = document.querySelector("#stat-highlight-table");

let isTableSelect = false;

const updateHighlightOptions = function (keepSelection = false) {
    if (statHighlight) {
        let highlightedValue = statHighlight.value;

        statHighlight.innerHTML = "";
        if (statHighlightTable) statHighlightTable.innerHTML = "";

        let option = document.createElement("option");
        option.value = "";
        option.text = "";
        statHighlight.appendChild(option);
        if (statHighlightTable) statHighlightTable.appendChild(option.cloneNode(true));

        highlightColumn = statHighlightColumn ? statHighlightColumn.value : highlightColumn;

        if (highlightValueOptions[highlightColumn]) {
            for (col of highlightValueOptions[highlightColumn].sort()) {
                if (col) {
                    const option = document.createElement("option");
                    option.value = col;
                    option.text = col;
                    if (typeof highlightColumns !== "undefined" && highlightColumns[highlightColumn].default) {
                        option.selected = col.toString() === highlightColumns[highlightColumn].default.toString() ||
                            (highlightColumns[highlightColumn].default === "_max" && col === Math.max(...highlightValueOptions[highlightColumn])) ||
                            (highlightColumns[highlightColumn].default === "_min" && col === Math.min(...highlightValueOptions[highlightColumn])) ? true : false;
                    }
                    statHighlight.appendChild(option);
                    if (statHighlightTable) statHighlightTable.appendChild(option.cloneNode(true));

                    if (keepSelection && col === highlightedValue) {
                        statHighlight.value = col;
                        if (statHighlightTable) statHighlightTable.value = col;
                    }
                }
            }
        }
    }
}

let pointStyleImages = {};
let pointStyleImageSource = [];
const highlightValueOptions = {};

if (statHighlightColumn && highlightColumns) {
    if (typeof selectedRows !== "undefined") {
        let option = document.createElement("option");
        option.value = 'Selection';
        option.text = 'Selected';
        statHighlightColumn.appendChild(option);
        if (statHighlightTableColumn) statHighlightTableColumn.appendChild(option.cloneNode(true));

        highlightValueOptions['Selection'] = [];
    }

    for (col of Object.keys(highlightColumns)) {
        let option = document.createElement("option");
        option.value = col;
        option.text = highlightColumns[col].name;
        statHighlightColumn.appendChild(option);
        if (statHighlightTableColumn) statHighlightTableColumn.appendChild(option.cloneNode(true));

        highlightValueOptions[col] = [];
    }

    statHighlightColumn.addEventListener('change', () => {
        if (statHighlightTableColumn) statHighlightTableColumn.value = statHighlightColumn.value;
        updateHighlightOptions();
        updateChart(false);
    });
    if (statHighlightTableColumn)
        statHighlightTableColumn.addEventListener('change', () => {
            statHighlightColumn.value = statHighlightTableColumn.value;
            updateHighlightOptions();
            updateChart(false);
        });
} else if (typeof highlightColumn !== 'undefined') {
    highlightValueOptions[highlightColumn] = [];
}

if (statHighlight) {
    statHighlight.addEventListener('change', () => {
        if (typeof highlightColumns !== "undefined" && highlightColumns[highlightColumn]) {
            highlightColumns[highlightColumn].default = statHighlight.value;
        }
        if (statHighlightTable) statHighlightTable.value = statHighlight.value;
        updateChart(false);
    });
}
if (statHighlightTable) {
    statHighlightTable.addEventListener('change', () => {
        if (typeof highlightColumns !== "undefined" && highlightColumns[highlightColumn]) {
            highlightColumns[highlightColumn].default = statHighlightTable.value;
        }
        statHighlight.value = statHighlightTable.value;
        updateChart(false);
    });
}

let optionGroupX;
let optionGroupY;

const nonHeadingOptions = [];

let chartStats = {};
let chartStatColumns = [];

const updateChartColumns = (cols) => {
    if (cols.indexOf('Select') >= 0) isTableSelect = true;

    let chartColumnsAvailable = { ...chartColumns };

    Object.keys(chartColumns).forEach(key => {
        if (cols.indexOf(key) === -1 && !chartColumns[key].heading) { delete chartColumnsAvailable[key] }
    });

    let selectedX = statDropdownX.value;
    let selectedY = statDropdownY.value;

    let inSelectionX = false;
    let inSelectionY = false;

    //for (i = 0; i < statDropdownX.length; i++) statDropdownX.remove(i);
    //for (i = 0; i < statDropdownY.length; i++) statDropdownY.remove(i);
    statDropdownX.innerHTML = "";
    statDropdownY.innerHTML = "";

    for (col of Object.keys(chartColumnsAvailable)) {
        if (chartColumns[col].heading) {
            optionGroupX = document.createElement("optgroup");
            optionGroupX.label = chartColumns[col].name;
            optionGroupY = optionGroupX.cloneNode(true);
            statDropdownX.appendChild(optionGroupX);
            statDropdownY.appendChild(optionGroupY);
        } else {
            const option = document.createElement("option");
            option.value = col;
            option.text = chartColumns[col].name;
            nonHeadingOptions.push(col);
            if (optionGroupX) {
                optionGroupX.appendChild(option);
                optionGroupY.appendChild(option.cloneNode(true));
            } else {
                statDropdownX.appendChild(option);
                statDropdownY.appendChild(option.cloneNode(true));
            }
            if (col === selectedX) { statDropdownX.value = col; inSelectionX = true; }
            if (col === selectedY) { statDropdownY.value = col; inSelectionY = true; }
        }
    }

    if (!inSelectionX) statDropdownX.value = defaultX;
    if (!inSelectionY) statDropdownY.value = defaultY;

    if (statDropdownX.selectedIndex === -1) statDropdownX.selectedIndex = 0;
    if (statDropdownY.selectedIndex === -1) statDropdownY.selectedIndex = 0;

    chartStatColumns = [...labelColumns, ...Object.keys(chartColumnsAvailable)];
    if (typeof highlightColumns !== "undefined") {
        chartStatColumns = [...new Set([...chartStatColumns, ...Object.keys(highlightColumns)])]
    }
    if (typeof highlightColumn !== "undefined" && highlightColumn) {
        chartStatColumns = [...new Set([...chartStatColumns, highlightColumn])]
    };
    // if (chartStatColumns.indexOf('Selection') >= 0) {
    //     chartStatColumns.splice(chartStatColumns.indexOf('Selection'), 1);
    // }

    for (col of chartStatColumns) {
        chartStats[col] = [];
    }
}

// let filteredRowCountPrevious = 0;
// let filteredRowCount = 0;

const prepareChart = function () {
    const dataTemp = Reactable.getInstance(reactableId).data;
    pointStyleImageSource = [];

    if (dataTemp.length > 0) {
        updateChartColumns(Object.keys(dataTemp[0]));
        let imgSrc;
        let img;

        for (col of Object.keys(highlightValueOptions)) {
            if (col !== "Selection") highlightValueOptions[col] = [];
        }

        for (dataRow of dataTemp) {
            for (col of chartStatColumns) {
                chartStats[col].push(dataRow[col]);
                if ((typeof highlightColumns !== 'undefined' && Object.keys(highlightColumns).indexOf(col) >= 0 ||
                    typeof highlightColumn !== 'undefined' && col === highlightColumn) && !highlightValueOptions[col].includes(dataRow[col])) {
                    highlightValueOptions[col].push(dataRow[col]);
                }
            }
            if (typeof pointImageColumn !== "undefined") {
                if (dataRow[pointImageColumn] && dataRow[pointImageColumn] !== "NA") {
                    imgSrc = dataRow[pointImageColumn];

                    img = new Image();
                    img.src = imgSrc;
                    if (window.innerWidth < 800) {
                        img.height = "15";
                        img.width = "15";
                    } else {
                        img.height = "20";
                        img.width = "20";
                    }
                } else {
                    imgSrc = 'circle';
                    img = 'circle';
                }
                if (!pointStyleImages[imgSrc]) {
                    pointStyleImages[imgSrc] = img;
                }
                pointStyleImageSource.push(imgSrc);
            }
        }

        updateHighlightOptions(true);
        updateChart();
    }
}

window.addEventListener('DOMContentLoaded', (event) => {
    // Reactable.onStateChange(reactableId, state => {
    //     filteredRowCount = Reactable.getInstance(reactableId).filteredRows.length;
    //     if (filteredRowCount !== filteredRowCountPrevious) {
    //         updateChart();
    //         filteredRowCountPrevious = filteredRowCount;
    //     }
    // })

    prepareChart();
});

statDropdownX.addEventListener('change', (e) => { updateChart(); });
statDropdownY.addEventListener('change', (e) => { updateChart(); });

const updateChart = function (animation = false) {
    refreshView();

    const datasets = [];

    const data = [];
    const dataHighlight = [];
    const labels = [];
    const labelsHighlight = [];
    const pointStyles = [];
    const pointStylesHighlight = [];
    const selectedAnnotations = {};
    let x;
    let y;
    let labelText;
    const xRange = [];
    const yRange = [];
    const drawDiagonalLine = typeof diagonalLines !== "undefined" && (diagonalLines[statDropdownX.value] === statDropdownY.value || diagonalLines[statDropdownY.value] === statDropdownX.value);

    const filteredRows = Object.keys(Reactable.getInstance(reactableId).filteredRowsById);

    const highlightValue = statHighlight ? statHighlight.options[statHighlight.selectedIndex].text : null;

    if (selectionText) updateSelectionText();

    chartStats[statDropdownX.value].forEach((element, index) => {
        if (filteredRows.includes(index.toString())) {
            x = parseFloat(element);
            y = parseFloat(chartStats[statDropdownY.value][index]);
            if (typeof highlightColumn === 'string' && ((highlightColumn === 'Selection' && selectedRows.indexOf(index) >= 0) || (highlightValue && chartStats[highlightColumn][index] && chartStats[highlightColumn][index].toString() === highlightValue))) {
                dataHighlight.push({ x: x, y: y, index: index });
                labelsHighlight.push(chartStats[labelColumns[0]][index] + (labelColumns.length == 1 ? "" : " (" + chartStats[labelColumns[1]][index] + ")"));
                if (Object.keys(pointStyleImages).length > 0 && (highlightColumn !== 'Selection' || !showLabels)) {
                    pointStylesHighlight.push(pointStyleImages[pointStyleImageSource[index]]);
                }
                if (highlightColumn === 'Selection' && selectedRows.indexOf(index) >= 0 && showLabels && !isNaN(x) && !isNaN(y)) {
                    labelText = chartStats[labelColumns[0]][index];
                    if (typeof labelColumnsSticky !== "undefined" && labelColumnsSticky > 1 && labelColumns.length > 1) {
                        labelText = labelText + " (" + chartStats[labelColumns[1]][index] + ")";
                    }

                    selectedAnnotations[`label${index}`] = {
                        type: 'label',
                        xValue: x,
                        yValue: y,
                        content: labelText,
                        backgroundColor: 'rgba(255,255,255,0.7)',
                        font: { size: 10 },
                        padding: 1
                    }
                }
            } else {
                data.push({ x: x, y: y, index: index });
                labels.push(chartStats[labelColumns[0]][index] + (labelColumns.length == 1 ? "" : " (" + chartStats[labelColumns[1]][index] + ")"));
                if (Object.keys(pointStyleImages).length > 0) {
                    pointStyles.push(pointStyleImages[pointStyleImageSource[index]]);
                }
            }
            if (!isNaN(x)) {
                if (xRange.length === 0) {
                    xRange.push(x, x);
                } else {
                    if (x < xRange[0]) xRange[0] = x;
                    if (x > xRange[1]) xRange[1] = x;
                }
            }
            if (!isNaN(y)) {
                if (yRange.length === 0) {
                    yRange.push(y, y);
                } else {
                    if (y < yRange[0]) yRange[0] = y;
                    if (y > yRange[1]) yRange[1] = y;
                }
            }
        }
    });

    const dataset = {
        data: data,
        pointRadius: 4,
        order: 2,
        borderColor: '#670099aa',
        backgroundColor: '#d79ff5aa'
    }
    if (Object.keys(pointStyleImages).length > 0 && pointStylesHighlight.length == 0 && pointStyles.length <= 50) {
        dataset.pointStyle = pointStyles;
    }
    datasets.push(dataset);

    if (typeof highlightColumn === 'string' && (highlightColumn === 'Selection' || highlightValue)) {
        const datasetHighlight = {
            data: dataHighlight,
            pointRadius: 4,
            order: 1,
            borderColor: '#ff8300',
            backgroundColor: '#ffce99'
        }
        if (Object.keys(pointStyleImages).length > 0 && pointStylesHighlight.length <= 50) {
            datasetHighlight.pointStyle = pointStylesHighlight;
        }
        datasets.push(datasetHighlight);
    }

    chart.data.datasets = datasets;

    const xLabel = statDropdownX.options[statDropdownX.selectedIndex].text;
    const yLabel = statDropdownY.options[statDropdownY.selectedIndex].text;
    let xDec = chartColumns[statDropdownX.value].dec;
    let yDec = chartColumns[statDropdownY.value].dec;

    if (typeof xDec === 'undefined') { xDec = 1 };
    if (typeof yDec === 'undefined') { yDec = 1 };

    if (typeof chartColumns !== 'undefined' && chartColumns[statDropdownX.value].reverse) {
        chart.options.scales.x.reverse = true;
    } else {
        chart.options.scales.x.reverse = false;
    }
    if (typeof chartColumns !== 'undefined' && chartColumns[statDropdownY.value].reverse) {
        chart.options.scales.y.reverse = true;
    } else {
        chart.options.scales.y.reverse = false;
    }

    chart.options.scales.x.suggestedMin = xRange[0] - 0.05 * (xRange[1] - xRange[0]);
    chart.options.scales.x.suggestedMax = xRange[1] + 0.05 * (xRange[1] - xRange[0]);
    chart.options.scales.y.suggestedMin = yRange[0] - 0.05 * (yRange[1] - yRange[0]);
    chart.options.scales.y.suggestedMax = yRange[1] + 0.05 * (yRange[1] - yRange[0]);

    chart.options.scales.x.title.text = xLabel;
    chart.options.scales.y.title.text = yLabel;
    chart.options.plugins.tooltip.callbacks.label = function (context) {
        let tooltip = xLabel + ": " + context.parsed.x.toFixed(xDec);
        tooltip += "  |  " + yLabel + ": " + context.parsed.y.toFixed(yDec);
        return tooltip;
    };
    chart.options.plugins.tooltip.callbacks.beforeLabel = function (context) {
        if (context.datasetIndex == 0) {
            let tooltip = labels[context.dataIndex];
            return tooltip;
        } else {
            let tooltip = labelsHighlight[context.dataIndex];
            return tooltip;
        }
    };
    if (drawDiagonalLine && xRange[0] < xRange[1]) {
        selectedAnnotations['diagonalLine'] = {
            drawTime: 'beforeDatasetsDraw',
            type: 'line',
            borderWidth: 1,
            xMin: xRange[0] - 0.05 * (xRange[1] - xRange[0]),
            xMax: xRange[1] + 0.05 * (xRange[1] - xRange[0]),
            yMin: xRange[0] - 0.05 * (xRange[1] - xRange[0]),
            yMax: xRange[1] + 0.05 * (xRange[1] - xRange[0])
        }
    }
    if (Object.keys(selectedAnnotations).length > 0) {
        chart.options.plugins.annotation = {
            annotations: selectedAnnotations
        }
    } else {
        delete chart.options.plugins.annotation;
    }

    chart.options.animation = false; // disable all animations

    if (animation) {
        chart.update();
    } else {
        chart.update('none');
    }
}

const ctx = document.getElementById('stats-chart');

const chart = new Chart(ctx, {
    type: 'scatter',
    data: {
        datasets: []
    },
    options: {
        maintainAspectRatio: false,
        scales: {
            x: {
                title: {
                    display: true,
                    text: "",
                    font: {
                        weight: "bold"
                    },
                    color: "#333333"
                },
                grid: {
                    color: function (context) {
                        if (context.tick.value == 0) {
                            return "#878787"
                        } else {
                            return "#f5f5f5"
                        }
                    }
                },
                ticks: {
                    color: "#333333",
                    callback: function (value, index, ticks) {
                        if (parseInt(value) >= 1000) {
                            return value.toString();
                        } else {
                            return Chart.Ticks.formatters.numeric.apply(this, [value, index, ticks]);
                        }
                    }
                }
            },
            y: {
                title: {
                    display: true,
                    text: "",
                    font: {
                        weight: "bold"
                    },
                    color: "#333333"
                },
                grid: {
                    color: function (context) {
                        if (context.tick.value == 0) {
                            return "#878787"
                        } else {
                            return "#f5f5f5"
                        }
                    }
                },
                ticks: {
                    color: "#333333",
                    callback: function (value, index, ticks) {
                        if (parseInt(value) >= 1000) {
                            return value.toString();
                        } else {
                            return Chart.Ticks.formatters.numeric.apply(this, [value, index, ticks]);
                        }
                    }
                }
            }
        },
        plugins: {
            legend: {
                display: false
            },
            tooltip: {
                callbacks: {}
            }
        },
        onClick: (event, elements, chart) => {
            if (highlightColumn === 'Selection' && elements[0]) {
                for (i = 0; i < elements.length; i++) {
                    if ('raw' in elements[i].element.$context)
                        selectRow(elements[i].element.$context.raw.index);
                }
                updateChart(false);
            }
        }
    }

});