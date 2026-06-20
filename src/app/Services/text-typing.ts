import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class TextTyping {
  textTyping(text: string, el: HTMLElement) {
    let startingLength = 0;
    let finalText = '';
    const myI = setInterval(() => {
      if (text.length > startingLength) {
        finalText += text[startingLength];
        el.textContent = finalText;
        startingLength++;
      } else {
        clearInterval(myI);
      }
    }, 50);
    return text;
  }

}
