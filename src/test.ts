import { NgModule } from '@angular/core';
import { getTestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';

@NgModule({
  providers: [
    provideZonelessChangeDetection(),
    provideHttpClient(),
    provideRouter([])
  ],
})
class GlobalTestModule {}

// Initialize the Angular testing environment.
getTestBed().initTestEnvironment(
  [BrowserTestingModule, GlobalTestModule],
  platformBrowserTesting()
);
