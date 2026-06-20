import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProgramBox } from './program-box';

describe('ProgramBox', () => {
  let component: ProgramBox;
  let fixture: ComponentFixture<ProgramBox>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProgramBox]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProgramBox);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
