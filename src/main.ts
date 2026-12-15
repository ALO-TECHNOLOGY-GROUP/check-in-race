import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { takeKeyFromUrl } from './app/core/data-store';

// A join link (…/#key=…) connects this device to the shared scoreboard.
takeKeyFromUrl();

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
