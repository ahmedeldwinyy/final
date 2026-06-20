import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProgramsSection } from './programs-section';

describe('ProgramsSection', () => {
  let component: ProgramsSection;
  let fixture: ComponentFixture<ProgramsSection>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProgramsSection]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProgramsSection);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
