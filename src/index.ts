window.addEventListener('unhandledrejection', function (event) {
    console.log(event.reason);
    console.log(event.promise);
    if (event.reason && event.reason.stack) {
        console.log(event.reason.stack);
    }
});

import { TPWebApp } from "./app/app.js";

const urlParams = new URLSearchParams(window.location.search);
const id = urlParams.get('id');
const reconnect = urlParams.get('reconnect') !== 'false';

if (id) {
    const app = new TPWebApp();
    const init = await app.init(id, reconnect);
    console.log('App Initialized :: ', init);
}