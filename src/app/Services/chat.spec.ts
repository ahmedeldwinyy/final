import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { Chat } from './chat';
import { environment } from '../../Environments/environment.development';

describe('Chat', () => {
  let service: Chat;
  let httpTestingController: HttpTestingController;
  const apiUrl = environment.apiUrl;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        Chat,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    service = TestBed.inject(Chat);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should send a message via POST', () => {
    const mockResponse = { answer: 'AI response text', success: true };
    service.sendMsg('Hello chatbot').subscribe(res => {
      expect(res).toEqual(mockResponse as any);
    });

    const req = httpTestingController.expectOne(`${apiUrl}api/v1/chat/`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ query: 'Hello chatbot', top_k: 5 });
    req.flush(mockResponse);
  });

  it('should request chat stats via GET', () => {
    const mockStats = { service_status: 'operational' };
    service.getChatStats().subscribe(res => {
      expect(res).toEqual(mockStats);
    });

    const req = httpTestingController.expectOne(`${apiUrl}api/v1/chat/stats`);
    expect(req.request.method).toBe('GET');
    req.flush(mockStats);
  });

  it('should request chat readiness via GET', () => {
    const mockReadiness = { chat_ready: true };
    service.getChatReadiness().subscribe(res => {
      expect(res).toEqual(mockReadiness);
    });

    const req = httpTestingController.expectOne(`${apiUrl}api/v1/chat/readiness`);
    expect(req.request.method).toBe('GET');
    req.flush(mockReadiness);
  });
});
