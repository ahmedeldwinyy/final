import { ComponentFixture, TestBed } from '@angular/core/testing';

import { QaDashboard } from './qa-dashboard';

describe('QaDashboard', () => {
  let component: QaDashboard;
  let fixture: ComponentFixture<QaDashboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QaDashboard]
    })
    .compileComponents();

    fixture = TestBed.createComponent(QaDashboard);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
