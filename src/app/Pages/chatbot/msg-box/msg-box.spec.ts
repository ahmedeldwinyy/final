import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MsgBox } from './msg-box';

describe('MsgBox', () => {
  let component: MsgBox;
  let fixture: ComponentFixture<MsgBox>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MsgBox]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MsgBox);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
