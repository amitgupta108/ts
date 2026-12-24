window.addEventListener('unhandledrejection', function (event) {
    console.log(event.reason);
    console.log(event.promise);
    if (event.reason && event.reason.stack) {
        console.log(event.reason.stack);
    }
});

import { Session } from "./user/session.js";
import { TPWebApp } from "./app/app.js";
import type { AppProfile } from "./utils/types.js";

const urlParams = new URLSearchParams(window.location.search);
const id = urlParams.get('id');
const reconnect = urlParams.get('reconnect');

const session = new Session();
const app = new TPWebApp();

session.init(id as string)
    .then((profile: AppProfile) => {
        app.init(profile);
        if (reconnect !== 'false')
            app.connect();
    }).catch((err) => {
        console.error(err);
    });
