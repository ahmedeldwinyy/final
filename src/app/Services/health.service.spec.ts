import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { HealthService } from './health.service';
import { environment } from '../../Environments/environment.development';

describe('HealthService', () => {
  let service: HealthService;
  let httpTestingController: HttpTestingController;
  const apiUrl = environment.apiUrl;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        HealthService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    service = TestBed.inject(HealthService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should request health check data via GET', () => {
    const mockData = { overall_status: 'healthy' };
    service.getHealth().subscribe(res => {
      expect(res).toEqual(mockData);
    });

    const req = httpTestingController.expectOne(`${apiUrl}api/v1/health/`);
    expect(req.request.method).toBe('GET');
    req.flush(mockData);
  });

  it('should request liveness probe data via GET', () => {
    const mockData = { status: 'alive' };
    service.getLive().subscribe(res => {
      expect(res).toEqual(mockData);
    });

    const req = httpTestingController.expectOne(`${apiUrl}api/v1/health/live`);
    expect(req.request.method).toBe('GET');
    req.flush(mockData);
  });

  it('should request readiness probe data via GET', () => {
    const mockData = { status: 'ready' };
    service.getReady().subscribe(res => {
      expect(res).toEqual(mockData);
    });

    const req = httpTestingController.expectOne(`${apiUrl}api/v1/health/ready`);
    expect(req.request.method).toBe('GET');
    req.flush(mockData);
  });

  it('should request startup status via GET', () => {
    const mockData = { status: 'ready' };
    service.getStartup().subscribe(res => {
      expect(res).toEqual(mockData);
    });

    const req = httpTestingController.expectOne(`${apiUrl}api/v1/health/startup`);
    expect(req.request.method).toBe('GET');
    req.flush(mockData);
  });

  it('should request features status via GET', () => {
    const mockData = { features_available: true };
    service.getFeatures().subscribe(res => {
      expect(res).toEqual(mockData);
    });

    const req = httpTestingController.expectOne(`${apiUrl}api/v1/health/features`);
    expect(req.request.method).toBe('GET');
    req.flush(mockData);
  });

  it('should request Qdrant health details via GET', () => {
    const mockData = { status: 'healthy', latency_ms: 10 };
    service.getQdrant().subscribe(res => {
      expect(res).toEqual(mockData);
    });

    const req = httpTestingController.expectOne(`${apiUrl}api/v1/health/qdrant`);
    expect(req.request.method).toBe('GET');
    req.flush(mockData);
  });

  it('should request consistency check status with document filter via GET', () => {
    const mockData = { is_aligned: true };
    service.getConsistency(123).subscribe(res => {
      expect(res).toEqual(mockData);
    });

    const req = httpTestingController.expectOne(`${apiUrl}api/v1/health/consistency?doc_id=123`);
    expect(req.request.method).toBe('GET');
    req.flush(mockData);
  });

  it('should request consistency check status without document filter via GET', () => {
    const mockData = { is_aligned: true };
    service.getConsistency().subscribe(res => {
      expect(res).toEqual(mockData);
    });

    const req = httpTestingController.expectOne(`${apiUrl}api/v1/health/consistency`);
    expect(req.request.method).toBe('GET');
    req.flush(mockData);
  });

  it('should request chat readiness status via GET', () => {
    const mockData = { chat_ready: true };
    service.getChatReadiness().subscribe(res => {
      expect(res).toEqual(mockData);
    });

    const req = httpTestingController.expectOne(`${apiUrl}api/v1/chat/readiness`);
    expect(req.request.method).toBe('GET');
    req.flush(mockData);
  });
});
