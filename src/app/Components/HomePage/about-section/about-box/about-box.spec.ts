import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AboutBox } from './about-box';

describe('AboutBox', () => {
  let component: AboutBox;
  let fixture: ComponentFixture<AboutBox>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AboutBox]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AboutBox);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
