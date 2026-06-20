import { Pipe, PipeTransform } from '@angular/core';
import { marked } from 'marked';

@Pipe({
  name: 'mdToHtml',
  standalone: true
})
export class MdToHtmlPipe implements PipeTransform {
  async transform(value: string): Promise<string> {
    if (!value) return '';
    // marked.parse returns a Promise in its newer versions, so we await it
    return await marked.parse(value);
  }
}
