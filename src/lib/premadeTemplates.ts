export interface StudioElement {
  id: string;
  type: 'text' | 'rect' | 'qr' | 'signature' | 'image';
  text?: string;
  src?: string; // base64 data URL for PNG signatures or custom images
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize?: number;
  fontFamily?: 'sans' | 'serif' | 'mono';
  fontWeight?: string;
  fontStyle?: string;
  color?: string;
  align?: 'left' | 'center' | 'right';
  stroke?: string | null;
  strokeWidth?: number;
  fill?: string | null;
}

export interface PremadeTemplate {
  key: string;
  name: string;
  category: string;
  description: string;
  theme: string;
  backgroundColor: string;
  accentColor: string;
  textColor: string;
  elements: StudioElement[];
}

export const PREMADE_TEMPLATES: PremadeTemplate[] = [
  {
    key: 'midnight-gold',
    name: 'Midnight Gold',
    category: 'Award & Graduation',
    description: 'Classic cream canvas with double gold frame and formal centered layout.',
    theme: 'gold',
    backgroundColor: '#FCF8EF',
    accentColor: '#C08A26',
    textColor: '#0B1226',
    elements: [
      { id: 'outer-border', type: 'rect', x: 28, y: 28, width: 1144, height: 794, stroke: '#C08A26', strokeWidth: 3, fill: null },
      { id: 'inner-border', type: 'rect', x: 42, y: 42, width: 1116, height: 766, stroke: '#D8BF8A', strokeWidth: 1.5, fill: null },
      { id: 'kicker', type: 'text', text: 'CERTIFICATE OF ACHIEVEMENT', x: 150, y: 120, width: 900, height: 34, fontSize: 20, fontWeight: 'bold', color: '#9A6608', align: 'center' },
      { id: 'subtitle', type: 'text', text: 'This is to certify that', x: 200, y: 190, width: 800, height: 36, fontSize: 26, fontStyle: 'italic', color: '#6E6552', align: 'center' },
      { id: 'student-name', type: 'text', text: '{{student_name}}', x: 100, y: 255, width: 1000, height: 80, fontSize: 64, fontWeight: 'bold', color: '#0B1226', align: 'center' },
      { id: 'rule', type: 'rect', x: 380, y: 345, width: 440, height: 2, stroke: null, strokeWidth: 0, fill: '#C08A26' },
      { id: 'college', type: 'text', text: '{{college_name}}', x: 200, y: 366, width: 800, height: 34, fontSize: 22, color: '#6E6552', align: 'center' },
      { id: 'event-name', type: 'text', text: '{{event_name}}', x: 120, y: 428, width: 960, height: 46, fontSize: 32, fontWeight: 'bold', color: '#0B1226', align: 'center' },
      { id: 'achievement', type: 'text', text: '{{achievement}}', x: 160, y: 488, width: 880, height: 36, fontSize: 22, fontStyle: 'italic', color: '#6E6552', align: 'center' },
      { id: 'issue-date', type: 'text', text: 'Issued: {{issue_date}}', x: 100, y: 655, width: 340, height: 30, fontSize: 18, color: '#6E6552', align: 'left' },
      { id: 'cert-id', type: 'text', text: 'ID: {{certificate_id}}', x: 430, y: 655, width: 340, height: 30, fontSize: 16, fontWeight: 'bold', color: '#0B1226', align: 'center' },
      { id: 'qr-code', type: 'qr', x: 960, y: 590, width: 140, height: 140 },
    ],
  },
  {
    key: 'onyx-gold',
    name: 'Onyx & Gold',
    category: 'Hackathon Winner',
    description: 'Dark executive canvas with bold gold accents tailored for hackathons and grand prizes.',
    theme: 'onyx',
    backgroundColor: '#0B1124',
    accentColor: '#F2B84B',
    textColor: '#F7F1E3',
    elements: [
      { id: 'outer-border', type: 'rect', x: 26, y: 26, width: 1148, height: 798, stroke: '#F2B84B', strokeWidth: 3, fill: null },
      { id: 'inner-border', type: 'rect', x: 42, y: 42, width: 1116, height: 766, stroke: '#7A6128', strokeWidth: 1, fill: null },
      { id: 'top-bar', type: 'rect', x: 460, y: 102, width: 280, height: 36, stroke: '#F2B84B', strokeWidth: 1.5, fill: '#152042' },
      { id: 'kicker', type: 'text', text: 'CERTIFICATE OF EXCELLENCE', x: 200, y: 108, width: 800, height: 28, fontSize: 16, fontWeight: 'bold', color: '#F2B84B', align: 'center' },
      { id: 'subtitle', type: 'text', text: 'Proudly presented to', x: 200, y: 196, width: 800, height: 36, fontSize: 25, fontStyle: 'italic', color: '#A9A28F', align: 'center' },
      { id: 'student-name', type: 'text', text: '{{student_name}}', x: 100, y: 260, width: 1000, height: 82, fontSize: 66, fontWeight: 'bold', color: '#F7F1E3', align: 'center' },
      { id: 'college', type: 'text', text: '{{college_name}}', x: 200, y: 360, width: 800, height: 34, fontSize: 22, color: '#D9A441', align: 'center' },
      { id: 'event-name', type: 'text', text: '{{event_name}}', x: 120, y: 425, width: 960, height: 46, fontSize: 34, fontWeight: 'bold', color: '#F7F1E3', align: 'center' },
      { id: 'achievement', type: 'text', text: '{{achievement}}', x: 160, y: 488, width: 880, height: 36, fontSize: 22, fontStyle: 'italic', color: '#A9A28F', align: 'center' },
      { id: 'issue-date', type: 'text', text: 'Issued: {{issue_date}}', x: 100, y: 660, width: 320, height: 30, fontSize: 18, color: '#A9A28F', align: 'left' },
      { id: 'cert-id', type: 'text', text: '{{certificate_id}}', x: 440, y: 660, width: 320, height: 30, fontSize: 17, fontWeight: 'bold', color: '#F2B84B', align: 'center' },
      { id: 'qr-code', type: 'qr', x: 960, y: 590, width: 140, height: 140 },
    ],
  },
  {
    key: 'royal-indigo',
    name: 'Royal Indigo',
    category: 'Bootcamp & Tech Cohort',
    description: 'Clean alabaster layout with deep indigo header stripe for courses and cohorts.',
    theme: 'indigo',
    backgroundColor: '#F7F8FD',
    accentColor: '#3F4BC4',
    textColor: '#141A46',
    elements: [
      { id: 'header-band', type: 'rect', x: 0, y: 0, width: 1200, height: 112, stroke: null, strokeWidth: 0, fill: '#141A46' },
      { id: 'accent-line', type: 'rect', x: 0, y: 112, width: 1200, height: 6, stroke: null, strokeWidth: 0, fill: '#3F4BC4' },
      { id: 'kicker', type: 'text', text: 'CERTIFICATE OF COMPLETION', x: 120, y: 40, width: 960, height: 34, fontSize: 22, fontWeight: 'bold', color: '#FFD37A', align: 'center' },
      { id: 'subtitle', type: 'text', text: 'This certifies that', x: 200, y: 195, width: 800, height: 36, fontSize: 24, color: '#5C6088', align: 'center' },
      { id: 'student-name', type: 'text', text: '{{student_name}}', x: 100, y: 256, width: 1000, height: 80, fontSize: 64, fontWeight: 'bold', color: '#141A46', align: 'center' },
      { id: 'college', type: 'text', text: '{{college_name}}', x: 200, y: 350, width: 800, height: 34, fontSize: 21, color: '#5C6088', align: 'center' },
      { id: 'event-name', type: 'text', text: '{{event_name}}', x: 120, y: 418, width: 960, height: 48, fontSize: 33, fontWeight: 'bold', color: '#3F4BC4', align: 'center' },
      { id: 'achievement', type: 'text', text: '{{achievement}}', x: 160, y: 480, width: 880, height: 36, fontSize: 22, fontStyle: 'italic', color: '#5C6088', align: 'center' },
      { id: 'completion', type: 'text', text: 'Completed: {{completion_date}}', x: 100, y: 635, width: 380, height: 28, fontSize: 16, color: '#5C6088', align: 'left' },
      { id: 'issue-date', type: 'text', text: 'Issued: {{issue_date}}', x: 100, y: 668, width: 380, height: 28, fontSize: 16, fontWeight: 'bold', color: '#141A46', align: 'left' },
      { id: 'cert-id', type: 'text', text: 'ID: {{certificate_id}}', x: 460, y: 668, width: 300, height: 28, fontSize: 15, fontWeight: 'bold', color: '#3F4BC4', align: 'center' },
      { id: 'qr-code', type: 'qr', x: 960, y: 590, width: 140, height: 140 },
    ],
  },
  {
    key: 'evergreen',
    name: 'Evergreen Academic',
    category: 'Workshop & Training',
    description: 'Botanical sage-tinted certificate with deep forest borders for seminars and training.',
    theme: 'forest',
    backgroundColor: '#F6F9F2',
    accentColor: '#1F7A4D',
    textColor: '#10261A',
    elements: [
      { id: 'outer-border', type: 'rect', x: 24, y: 24, width: 1152, height: 802, stroke: '#1F7A4D', strokeWidth: 4, fill: null },
      { id: 'inner-border', type: 'rect', x: 38, y: 38, width: 1124, height: 774, stroke: '#9CC4AA', strokeWidth: 1.5, fill: null },
      { id: 'kicker', type: 'text', text: 'CERTIFICATE OF PARTICIPATION', x: 150, y: 120, width: 900, height: 34, fontSize: 20, fontWeight: 'bold', color: '#17603B', align: 'center' },
      { id: 'subtitle', type: 'text', text: 'Awarded with appreciation to', x: 200, y: 192, width: 800, height: 36, fontSize: 25, fontStyle: 'italic', color: '#586A5D', align: 'center' },
      { id: 'student-name', type: 'text', text: '{{student_name}}', x: 100, y: 258, width: 1000, height: 80, fontSize: 64, fontWeight: 'bold', color: '#10261A', align: 'center' },
      { id: 'rule', type: 'rect', x: 400, y: 348, width: 400, height: 3, stroke: null, strokeWidth: 0, fill: '#1F7A4D' },
      { id: 'college', type: 'text', text: '{{college_name}}', x: 200, y: 368, width: 800, height: 34, fontSize: 21, color: '#586A5D', align: 'center' },
      { id: 'event-name', type: 'text', text: '{{event_name}}', x: 120, y: 428, width: 960, height: 46, fontSize: 32, fontWeight: 'bold', color: '#10261A', align: 'center' },
      { id: 'course', type: 'text', text: '{{course_name}}', x: 160, y: 486, width: 880, height: 34, fontSize: 22, fontStyle: 'italic', color: '#17603B', align: 'center' },
      { id: 'issue-date', type: 'text', text: 'Issued: {{issue_date}}', x: 100, y: 655, width: 320, height: 30, fontSize: 18, color: '#586A5D', align: 'left' },
      { id: 'cert-id', type: 'text', text: 'ID: {{certificate_id}}', x: 440, y: 655, width: 320, height: 30, fontSize: 16, fontWeight: 'bold', color: '#10261A', align: 'center' },
      { id: 'qr-code', type: 'qr', x: 960, y: 590, width: 140, height: 140 },
    ],
  },
  {
    key: 'minimalist-modern',
    name: 'Minimalist Modern',
    category: 'Conference & Speaker',
    description: 'Crisp contemporary white layout with bold left accent bar and left-aligned typography.',
    theme: 'gold',
    backgroundColor: '#FFFFFF',
    accentColor: '#0B1226',
    textColor: '#0B1226',
    elements: [
      { id: 'left-bar', type: 'rect', x: 0, y: 0, width: 42, height: 850, stroke: null, strokeWidth: 0, fill: '#0B1226' },
      { id: 'gold-stripe', type: 'rect', x: 42, y: 0, width: 10, height: 850, stroke: null, strokeWidth: 0, fill: '#F2AE2E' },
      { id: 'kicker', type: 'text', text: 'OFFICIAL CREDENTIAL', x: 110, y: 120, width: 600, height: 30, fontSize: 16, fontWeight: 'bold', color: '#D98F12', align: 'left' },
      { id: 'student-name', type: 'text', text: '{{student_name}}', x: 110, y: 205, width: 920, height: 84, fontSize: 66, fontWeight: 'bold', color: '#0B1226', align: 'left' },
      { id: 'college', type: 'text', text: '{{college_name}}', x: 110, y: 300, width: 800, height: 34, fontSize: 22, color: '#5C6088', align: 'left' },
      { id: 'rule', type: 'rect', x: 110, y: 356, width: 220, height: 4, stroke: null, strokeWidth: 0, fill: '#F2AE2E' },
      { id: 'event-name', type: 'text', text: '{{event_name}}', x: 110, y: 400, width: 900, height: 48, fontSize: 34, fontWeight: 'bold', color: '#0B1226', align: 'left' },
      { id: 'achievement', type: 'text', text: '{{achievement}}', x: 110, y: 462, width: 860, height: 36, fontSize: 22, color: '#4B5563', align: 'left' },
      { id: 'issue-date', type: 'text', text: 'Issued on {{issue_date}}', x: 110, y: 650, width: 380, height: 30, fontSize: 17, color: '#4B5563', align: 'left' },
      { id: 'cert-id', type: 'text', text: 'Certificate ID: {{certificate_id}}', x: 110, y: 688, width: 460, height: 28, fontSize: 15, fontWeight: 'bold', color: '#0B1226', align: 'left' },
      { id: 'qr-code', type: 'qr', x: 960, y: 585, width: 150, height: 150 },
    ],
  },
  {
    key: 'crimson-honor',
    name: 'Crimson Honor',
    category: 'Competition & Merit',
    description: 'Warm ivory paper framed in deep burgundy for merit awards and honors.',
    theme: 'gold',
    backgroundColor: '#FDF9F6',
    accentColor: '#8B1E3F',
    textColor: '#2A1019',
    elements: [
      { id: 'outer-border', type: 'rect', x: 26, y: 26, width: 1148, height: 798, stroke: '#8B1E3F', strokeWidth: 4, fill: null },
      { id: 'inner-border', type: 'rect', x: 40, y: 40, width: 1120, height: 770, stroke: '#D4A5B3', strokeWidth: 1.5, fill: null },
      { id: 'kicker', type: 'text', text: 'CERTIFICATE OF MERIT', x: 150, y: 122, width: 900, height: 34, fontSize: 22, fontWeight: 'bold', color: '#8B1E3F', align: 'center' },
      { id: 'subtitle', type: 'text', text: 'This honor is conferred upon', x: 200, y: 196, width: 800, height: 36, fontSize: 25, fontStyle: 'italic', color: '#6E4F59', align: 'center' },
      { id: 'student-name', type: 'text', text: '{{student_name}}', x: 100, y: 258, width: 1000, height: 80, fontSize: 64, fontWeight: 'bold', color: '#2A1019', align: 'center' },
      { id: 'rule', type: 'rect', x: 420, y: 346, width: 360, height: 2, stroke: null, strokeWidth: 0, fill: '#8B1E3F' },
      { id: 'college', type: 'text', text: '{{college_name}}', x: 200, y: 368, width: 800, height: 34, fontSize: 22, color: '#6E4F59', align: 'center' },
      { id: 'event-name', type: 'text', text: '{{event_name}}', x: 120, y: 428, width: 960, height: 46, fontSize: 32, fontWeight: 'bold', color: '#2A1019', align: 'center' },
      { id: 'achievement', type: 'text', text: '{{achievement}}', x: 160, y: 488, width: 880, height: 36, fontSize: 22, fontStyle: 'italic', color: '#8B1E3F', align: 'center' },
      { id: 'issue-date', type: 'text', text: 'Issued: {{issue_date}}', x: 100, y: 655, width: 320, height: 30, fontSize: 18, color: '#6E4F59', align: 'left' },
      { id: 'cert-id', type: 'text', text: 'ID: {{certificate_id}}', x: 440, y: 655, width: 320, height: 30, fontSize: 16, fontWeight: 'bold', color: '#2A1019', align: 'center' },
      { id: 'qr-code', type: 'qr', x: 960, y: 590, width: 140, height: 140 },
    ],
  },
];
