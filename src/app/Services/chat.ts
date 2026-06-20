import { Injectable } from '@angular/core';
import { environment } from '../../Environments/environment.development';
import { HttpClient } from '@angular/common/http';
import { ChatResponse } from '../Models/chat-response';

@Injectable({
  providedIn: 'root',
})
export class Chat {
  api:string = environment.apiUrl;
  constructor(public httpClient: HttpClient) {

  }
  sendMsg(text: string) {
    return this.httpClient.post<ChatResponse>(`${this.api}api/v1/chat/`, { query: text, top_k: 5 });
  }

  getChatStats() {
    return this.httpClient.get<any>(`${this.api}api/v1/chat/stats`);
  }

  getChatReadiness() {
    return this.httpClient.get<any>(`${this.api}api/v1/chat/readiness`);
  }
}
