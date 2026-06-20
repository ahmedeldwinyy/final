import { TestBed } from '@angular/core/testing';
import { AlertService } from './alert.service';

describe('AlertService', () => {
  let service: AlertService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AlertService);
    jasmine.clock().install();
  });

  afterEach(() => {
    jasmine.clock().uninstall();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should have a default alert state of null', () => {
    expect(service.alert()).toBeNull();
  });

  it('should set alert state on showAlert', () => {
    service.showAlert('Success message', 'success');
    expect(service.alert()).toEqual({ message: 'Success message', type: 'success' });
  });

  it('should clear alert on clear()', () => {
    service.showAlert('Test alert', 'danger');
    service.clear();
    expect(service.alert()).toBeNull();
  });

  it('should auto-clear alert after duration', () => {
    service.showAlert('Self-destructing alert', 'success', 2000);
    expect(service.alert()).toEqual({ message: 'Self-destructing alert', type: 'success' });
    
    jasmine.clock().tick(2000);
    expect(service.alert()).toBeNull();
  });

  it('should not clear alert if alert message changed in between', () => {
    service.showAlert('Alert 1', 'success', 2000);
    jasmine.clock().tick(1000);
    service.showAlert('Alert 2', 'danger', 2000);
    jasmine.clock().tick(1000); // 2000ms elapsed since Alert 1 started
    
    // Alert 1's timer fired, but Alert 2 should remain
    expect(service.alert()).toEqual({ message: 'Alert 2', type: 'danger' });
    
    jasmine.clock().tick(1000); // Alert 2's timer fires
    expect(service.alert()).toBeNull();
  });
});
