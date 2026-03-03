// create map of city of Calgary
var map = L.map('map').setView([51.04619055613446,-114.06160542305022], 11);

// add tile layer
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);

// add Traffic incidents layer
const access_token = MapToken;
traffic = L.tileLayer('https://api.mapbox.com/styles/v1/tonynguyen0326/cmm9pkrc700ax01sufjuuen4q/tiles/256/{z}/{x}/{y}?access_token=' + access_token, {
    tileSize: 512,
    zoomOffset: -1,
    attribution: '© <a href="https://apps.mapbox.com/feedback/">Mapbox</a> © <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>'
});

traffic.addTo(map);

// toggle layer
L.control.layers(
    null, {
        "2017 Traffic Incidents": traffic
    }).addTo(map);

// create legend for traffic data
var legend = L.control({position: 'bottomright'});

legend.onAdd = function (map) {
    var div = L.DomUtil.create('div', 'Legend');

    div.innerHTML += "<strong>2017 Traffic Incident Types</strong><br>";
    div.innerHTML += '<div><span class="legend-colour" style="background: rgb(238, 154, 27);"></span>Hazards</div>';
    div.innerHTML += '<div><span class="legend-colour" style="background: rgb(243, 27, 27);"></span>Vehicle Incidents</div>';
    div.innerHTML += '<div><span class="legend-colour" style="background: rgb(152, 20, 240);"></span>Train Incidents</div>';
    div.innerHTML += '<div><span class="legend-colour" style="background: rgb(40, 74, 246);"></span>Pedestrian Incidents</div>';
    div.innerHTML += '<div><span class="legend-colour" style="background: rgb(250, 243, 112);"></span>Restrictions</div>';
    div.innerHTML += '<div><span class="legend-colour" style="background: rgb(16, 244, 58);"></span>Traffic Light Incidents</div>';
    div.innerHTML += '<div><span class="legend-colour" style="background: rgb(27, 168, 238);"></span>Emergencies</div>';
    div.innerHTML += '<div><span class="legend-colour" style="background: rgb(191, 166, 155);"></span>Unspecified Incidents</div>';

    return div;
};

legend.addTo(map);

// pick date range
flatpickr('#DateRange', {
    "mode": "range",
    minDate: "1999-06-22",
    maxDate: "today"
});

// variable for all markers
let markers;

// variable for overlapping markers
let oms = new OverlappingMarkerSpiderfier(map);

// variable for clusters of markers
var clusters = L.markerClusterGroup();

// function to get permits
async function Permits() {
    
    // get date range
    const range = document.getElementById("DateRange").value;

    // split date range into 2 different variables
    const [start, end] = range.split(" to ");

    // add start and end times
    const startdate = `${start}T00:00:00`;
    const enddate = `${end}T23:59:59`;
    
    // query from date range
    const query = `SELECT * WHERE issueddate >= '${startdate}' AND issueddate <= '${enddate}'`;

    // use API
    const response = await fetch("https://data.calgary.ca/api/v3/views/c2es-76ed/query.geojson",
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-App-Token": "7KhC2GawryogXKbvxrR7l58Zd"
            },
            body: JSON.stringify({
                query: query
            })
        }
    );

    const result = await response.json();
    
    // remove previous markers, if any
    if (markers) {
        map.removeLayer(markers);
        oms.clearMarkers();
        clusters.clearLayers();
    }

    // add markers with popups 
    markers = L.geoJSON(result, {
        onEachFeature: function(feature, layer) {
            // get properties
            if (feature.properties) {
                const properties = feature.properties;
                const popupContent = `
                Issued Date: ${properties.issueddate || 'N/A'}<br>
                Work Class Group: ${properties.workclassgroup || 'N/A'}<br>
                Contractor Name: ${properties.contractorname || 'N/A'}<br>
                Community Name: ${properties.communityname || 'N/A'}<br>
                Original Address: ${properties.originaladdress || 'N/A'}`;
                // add popups to map
                layer.bindPopup(popupContent);
                
                // add markers to spiderfier
                oms.addMarker(layer);

                // add markers to cluster
                clusters.addLayer(layer);
            }
        }
    });

    // add cluster to map
    map.addLayer(clusters);
}