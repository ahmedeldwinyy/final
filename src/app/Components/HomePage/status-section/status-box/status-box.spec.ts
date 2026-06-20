import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StatusBox } from './status-box';

describe('StatusBox', () => {
  let component: StatusBox;
  let fixture: ComponentFixture<StatusBox>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatusBox]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StatusBox);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
