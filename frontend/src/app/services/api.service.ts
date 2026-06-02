import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:3000/api';

  getCourses(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/courses`);
  }

  createCourse(courseCode: string, name: string, students: any[]): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/courses`, { courseCode, name, students });
  }

  getCourseDetail(courseId: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/courses/${courseId}/detail`);
  }

  recordSessionAttendance(courseId: string, date: string, records: any[]): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/courses/${courseId}/sessions`, { date, records });
  }

  updateRecord(courseId: string, sessionId: string, studentId: string, status: string): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/courses/${courseId}/records`, { sessionId, studentId, status });
  }
}
export default ApiService;
