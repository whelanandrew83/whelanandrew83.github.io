mainViewDiv = document.getElementById("main-view");
routeDetails = document.getElementById("route-details");

// const stop_origin = 7000004;
// const stop_destination = 7015001;
// const route_number = "634";

const stop_origin = 7000035;
const stop_destination = 7000011;
const route_number = "501";

const refreshButton = document.querySelector("#refresh-button");
refreshButton.addEventListener('click', (e) => { fetchStopDisplay() });

const refreshButtonText = document.querySelector("#refresh-button-text");

const loadingIcon = document.querySelector("#loading-icon");
const refreshIcon = document.querySelector("#refresh-icon");

const pageLoading = function (loading = true) {
    if (loading) {
        mainViewDiv.classList.add("d-none");
        loadingIcon.classList.remove("d-none");
    } else {
        mainViewDiv.classList.remove("d-none");
        loadingIcon.classList.add("d-none");
    }
}

const formatTime = function (unix_timestamp) {
    if (!unix_timestamp) return "";

    let utc = new Date();
    let offset = utc.getTimezoneOffset();
    let local = new Date(unix_timestamp + offset * 60000);
    let hours = local.getHours();
    let minutes = local.getMinutes();

    hours = `0${hours}`;
    hours = hours.substr(hours.length - 2);

    minutes = `0${minutes}`;
    minutes = minutes.substr(minutes.length - 2);

    //return local.toLocaleTimeString().substring(0, 5);
    return `${hours}:${minutes}`
}

const stopsLoading = function (loading = true, error = false) {
    if (loading) {
        refreshButtonText.innerText = "Loading";
        refreshButton.disabled = true;
        //refreshError.classList.add("d-none");
        refreshIcon.classList.remove("d-none");
    } else {
        refreshButtonText.innerText = "Refresh";
        refreshButton.disabled = false;
        refreshIcon.classList.add("d-none");
        if (error) {
            //refreshError.classList.remove("d-none");
        } else {
            //refreshError.classList.add("d-none");
        }
    }
}

const extractStopDisplay = function (data) {
    stopDisplay = {
        stopName: [],
        route: [],
        destination: [],
        scheduledDuration: [],
        scheduledTime: [],
        isEstimate: [],
        delay: [],
        scheduledDurationNext: [],
        scheduledTimeNext: [],
        isEstimateNext: []
    };

    data.nextStopVisits.forEach(stopVisit => {
        stopDisplay.route.push(stopVisit.directionOfLine.lineNumber);
        stopDisplay.destination.push(stopVisit.directionOfLine.destinationName);

        let visit = stopVisit.stopVisits[0];
        stopDisplay.stopName.push(visit.stopName);

        if (visit.estimatedMinutesUntilDeparture == null) {
            stopDisplay.scheduledDuration.push(visit.scheduledMinutesUntilDeparture);
            stopDisplay.scheduledTime.push(formatTime(visit.scheduledDepartureTime));
            stopDisplay.isEstimate.push(0);
            stopDisplay.delay.push(null);
        } else {
            stopDisplay.scheduledDuration.push(visit.estimatedMinutesUntilDeparture);
            stopDisplay.scheduledTime.push(formatTime(visit.estimatedDepartureTime));
            stopDisplay.isEstimate.push(1);
            stopDisplay.delay.push(visit.estimatedMinutesUntilDeparture - visit.scheduledMinutesUntilDeparture);
        }

        if (stopVisit.stopVisits.length > 1) {
            visit = stopVisit.stopVisits[1];
            if (visit.estimatedMinutesUntilDeparture == null) {
                stopDisplay.scheduledDurationNext.push(visit.scheduledMinutesUntilDeparture);
                stopDisplay.scheduledTimeNext.push(formatTime(visit.scheduledDepartureTime));
                stopDisplay.isEstimateNext.push(0);
            } else {
                stopDisplay.scheduledDurationNext.push(visit.estimatedMinutesUntilDeparture);
                stopDisplay.scheduledTimeNext.push(formatTime(visit.estimatedDepartureTime));
                stopDisplay.isEstimateNext.push(1);
            }
        } else {
            stopDisplay.scheduledDurationNext.push(null);
            stopDisplay.scheduledTimeNext.push(null);
            stopDisplay.isEstimateNext.push(0);
        }
    });

    return stopDisplay;
}

const fetchStopDisplay = function () {
    stopsLoading(true);

    stopDisplayOrigin = null;
    stopDisplayDestination = null;

    is_origin = false;
    is_destination = false;

    fetch(`https://tas.mattersoft.fi/timetable/rest/stopdisplays/${stop_origin}`)
        .then((res) => res.json())
        .then((data) => {
            data;
            // console.log(data)

            stopDisplayOrigin = extractStopDisplay(data);

            fetch(`https://tas.mattersoft.fi/timetable/rest/stopdisplays/${stop_destination}`)
                .then((res) => res.json())
                .then((data) => {
                    data;
                    console.log(data)

                    routeDetails.innerHTML = `<h2>Bus Route ${route_number}</h2><hr>`;

                    stopDisplayDestination = extractStopDisplay(data);

                    console.log({ stopDisplayOrigin, stopDisplayDestination });

                    routeDetails.innerHTML += `<h3>Depart ${stopDisplayOrigin.stopName[0]} <a href="https://www.wheeloratings.com/metro.html?stop=${stop_origin}">(View stop)</a></h3>`;
                    stopDisplayOrigin.route.forEach((route, index) => {
                        if (route == route_number) {
                            is_origin = true;
                            routeDetails.innerHTML += `<p class="mb-1"><span class="fs-3"><b>${stopDisplayOrigin.scheduledTime[index]}</b> (${stopDisplayOrigin.scheduledDuration[index]} min)</span> ${stopDisplayOrigin.isEstimate[index] ? "(live tracking)" : "(scheduled)"}</p>`;
                            if (stopDisplayOrigin.scheduledTimeNext[index])
                                routeDetails.innerHTML += `<p><span class="fs-5">Next: <b>${stopDisplayOrigin.scheduledTimeNext[index]}</b></span></p>`;
                        }
                    });

                    if (!is_origin) routeDetails.innerHTML += `<p class="text-danger">No upcoming departures from this stop for route ${route_number}.</p>`;

                    routeDetails.innerHTML += `<hr><h3>Arrive ${stopDisplayDestination.stopName[0]} <a href="https://www.wheeloratings.com/metro.html?stop=${stop_destination}">(View stop)</a></h3>`;
                    stopDisplayDestination.route.forEach((route, index) => {
                        if (route == route_number) {
                            is_destination = true;
                            routeDetails.innerHTML += `<p class="mb-1"><span class="fs-3"><b>${stopDisplayDestination.scheduledTime[index]}</b> (${stopDisplayDestination.scheduledDuration[index]} min)</span> ${stopDisplayDestination.isEstimate[index] ? "(live tracking)" : "(scheduled)"}</p>`;
                            if (stopDisplayDestination.scheduledTimeNext[index])
                                routeDetails.innerHTML += `<p><span class="fs-5">Next: <b>${stopDisplayDestination.scheduledTimeNext[index]}</b></span></p>`;
                        }
                    });

                    if (!is_destination) routeDetails.innerHTML += `<p class="text-danger">No upcoming arrivals at this stop for route ${route_number}.</p>`;

                    stopsLoading(false);
                    pageLoading(false);

                    let d = new Date();
                    document.getElementById("refresh-time").innerHTML = `Refreshed at <b>${d.toLocaleTimeString()}</b>, ${d.toLocaleDateString()}`;

                    routeDetails.scrollIntoView();
                });
        });
}

fetchStopDisplay();