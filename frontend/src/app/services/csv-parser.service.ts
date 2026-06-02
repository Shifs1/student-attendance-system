import { Injectable } from '@angular/core';

export interface ParsedStudent {
  studentIdCode: string;
  name: string;
  email: string;
}

@Injectable({
  providedIn: 'root'
})
export class CsvParserService {
  parseRoster(fileContent: string): ParsedStudent[] {
    const lines = fileContent.split('\n');
    if (lines.length === 0) {
      throw new Error('CSV file is empty.');
    }

    const headers = lines[0].toLowerCase().trim().split(',');
    
    // Find column indexes based on header strings
    const idIdx = headers.indexOf('student_id');
    const nameIdx = headers.indexOf('name');
    const emailIdx = headers.indexOf('email');

    if (idIdx === -1 || nameIdx === -1 || emailIdx === -1) {
      throw new Error('CSV headers must include "student_id", "name", and "email".');
    }

    const students: ParsedStudent[] = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const columns = line.split(',');
      if (columns.length < 3) continue;

      students.push({
        studentIdCode: columns[idIdx].trim(),
        name: columns[nameIdx].trim(),
        email: columns[emailIdx].trim()
      });
    }

    if (students.length === 0) {
      throw new Error('No valid student rows found in the CSV file.');
    }

    return students;
  }
}
export default CsvParserService;
