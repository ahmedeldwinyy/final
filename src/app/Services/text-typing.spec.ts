import { TestBed } from '@angular/core/testing';

import { TextTyping } from './text-typing';

describe('TextTyping', () => {
  let service: TextTyping;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TextTyping);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
