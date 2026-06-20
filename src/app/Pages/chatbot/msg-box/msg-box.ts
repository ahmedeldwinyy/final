import { Component, Input } from '@angular/core';
import { MdToHtmlPipe } from '../../../Pipes/md-to-html-pipe';
import { AsyncPipe } from '@angular/common';

@Component({
  selector: 'app-msg-box',
  imports: [MdToHtmlPipe, AsyncPipe],
  templateUrl: './msg-box.html',
  styleUrl: './msg-box.css',
})
export class MsgBox {
  @Input({required: true}) msg = '';
  @Input({required: true}) isUser = true;
  @Input({ required: true }) isLoading? = false;
}
