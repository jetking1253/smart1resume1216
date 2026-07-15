import React from 'react';
import { Document, Image, Page, Path, StyleSheet, Svg, Text, View } from '@react-pdf/renderer';
import { registerResumePdfFonts } from './resumePdfFonts';
import { wrapResumePdfText } from './resumePdfText';
import type {
  CustomSectionViewModel,
  EducationSectionViewModel,
  PersonalSectionViewModel,
  ResumeSectionViewModel,
  ResumeViewModel,
  SkillsSectionViewModel,
  SummarySectionViewModel,
  TimelineSectionViewModel,
} from './resumeViewModel';

registerResumePdfFonts();

const A4_PAGE_WIDTH_POINTS = 595.28;
const A4_PAGE_HEIGHT_POINTS = 841.89;
const A4_PAGE_MARGIN_X_POINTS = 42;
const A4_PAGE_MARGIN_TOP_POINTS = 32;
const A4_PAGE_MARGIN_BOTTOM_POINTS = 34;

const CONTENT_WIDTH = A4_PAGE_WIDTH_POINTS - A4_PAGE_MARGIN_X_POINTS * 2;
const CONTENT_HEIGHT =
  A4_PAGE_HEIGHT_POINTS - A4_PAGE_MARGIN_TOP_POINTS - A4_PAGE_MARGIN_BOTTOM_POINTS;
const BODY_LINE_UNITS = 44;
const ENTRY_HEADING_LINE_UNITS = 29;
const PERSONAL_LINE_UNITS = 34;
const pdfFontSize = (viewModel: ResumeViewModel, multiplier: number) =>
  viewModel.layout.baseFontSize * multiplier * 0.75;

const createStyles = (viewModel: ResumeViewModel) => {
  const hasPhoto = viewModel.sections.some(
    (section) => section.kind === 'personal' && Boolean(section.photoUrl),
  );
  const reservedPhotoWidth = viewModel.layout.photoSize * 0.75 + 14;

  return StyleSheet.create({
    page: {
      backgroundColor: '#ffffff',
      color: '#1f2937',
      fontFamily: viewModel.font.family,
      fontSize: pdfFontSize(viewModel, 1),
      lineHeight: viewModel.layout.lineHeight,
      paddingTop: A4_PAGE_MARGIN_TOP_POINTS,
      paddingRight: A4_PAGE_MARGIN_X_POINTS,
      paddingBottom: A4_PAGE_MARGIN_BOTTOM_POINTS,
      paddingLeft: A4_PAGE_MARGIN_X_POINTS,
    },
    topBar: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 7,
      backgroundColor: '#2563eb',
    },
    section: {
      marginBottom: viewModel.layout.sectionSpacing * 0.75,
    },
    summarySection: {
      marginBottom: 6,
    },
    sectionTitleWrap: {
      marginBottom: 10,
    },
    sectionTitleRow: {
      borderBottomWidth: 1,
      borderBottomColor: '#e2e8f0',
      flexDirection: 'row',
      alignItems: 'center',
      paddingBottom: 6,
    },
    sectionTitleIcon: {
      height: 15,
      marginRight: 7,
      width: 15,
    },
    sectionTitleText: {
      color: '#111827',
      fontFamily: viewModel.font.family,
      fontSize: pdfFontSize(viewModel, 1.375),
      lineHeight: 1.2,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 24,
      marginBottom: 10,
    },
    personalBlock: {
      minHeight: hasPhoto ? viewModel.layout.photoSize * 0.75 + 4 : 0,
      paddingRight: hasPhoto ? reservedPhotoWidth : 0,
    },
    identity: {
      flexGrow: 1,
      flexShrink: 1,
    },
    name: {
      color: '#111827',
      fontFamily: viewModel.font.family,
      fontSize: pdfFontSize(viewModel, 2.125),
      lineHeight: viewModel.layout.lineHeight,
    },
    title: {
      color: '#2563eb',
      fontSize: pdfFontSize(viewModel, 1.125),
      lineHeight: viewModel.layout.lineHeight,
      marginTop: 5,
    },
    photo: {
      objectFit: 'cover',
    },
    contactRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
    },
    contactText: {
      color: '#4b5563',
      fontSize: pdfFontSize(viewModel, 0.94),
      lineHeight: viewModel.layout.lineHeight,
    },
    summaryText: {
      color: '#374151',
      lineHeight: viewModel.layout.lineHeight,
    },
    entry: {
      marginBottom: 12,
    },
    entryHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 16,
      marginBottom: 3,
    },
    entryIdentity: {
      flexGrow: 1,
      flexShrink: 1,
      maxWidth: CONTENT_WIDTH - 130,
    },
    company: {
      color: '#1f2937',
      fontFamily: viewModel.font.family,
      fontSize: pdfFontSize(viewModel, 1.125),
      lineHeight: 1.25,
    },
    role: {
      color: '#2563eb',
      fontSize: pdfFontSize(viewModel, 1),
      lineHeight: 1.35,
      marginTop: 3,
    },
    date: {
      color: '#6b7280',
      fontSize: pdfFontSize(viewModel, 0.94),
      lineHeight: 1.35,
      textAlign: 'right',
      width: 118,
    },
    description: {
      color: '#4b5563',
      lineHeight: viewModel.layout.lineHeight,
      marginTop: 5,
    },
    degree: {
      color: '#4b5563',
      lineHeight: 1.35,
      marginTop: 4,
    },
    year: {
      color: '#9ca3af',
      fontSize: pdfFontSize(viewModel, 0.94),
      lineHeight: 1.35,
      marginTop: 4,
    },
    skillGroup: {
      marginBottom: 5,
    },
    skillGroupName: {
      color: '#111827',
      fontFamily: viewModel.font.family,
      fontSize: pdfFontSize(viewModel, 0.95),
      lineHeight: 1.25,
      marginBottom: 2,
    },
    skillGroupKeywords: {
      color: '#374151',
      fontSize: pdfFontSize(viewModel, 0.95),
      lineHeight: 1.35,
    },
    customText: {
      color: '#4b5563',
      lineHeight: viewModel.layout.lineHeight,
    },
  });
};

type SectionIconName = ResumeSectionViewModel['icon'];

const iconPaths: Record<SectionIconName, string[]> = {
  personal: [
    'M20 21a8 8 0 0 0-16 0',
    'M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  ],
  summary: [
    'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z',
    'M14 2v6h6',
    'M8 13h8',
    'M8 17h8',
  ],
  experience: [
    'M4 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z',
    'M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',
    'M2 12h20',
  ],
  projects: ['M3 5h6l2 2h10a1 1 0 0 1 1 1v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a1 1 0 0 1 1-1z'],
  education: ['M2 10l10-5 10 5-10 5z', 'M6 12v5c3 2 9 2 12 0v-5', 'M22 10v6'],
  skills: ['M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z'],
  custom: [
    'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z',
    'M14 2v6h6',
    'M8 13h8',
    'M8 17h8',
  ],
};

const PdfSectionIcon: React.FC<{ name: SectionIconName; styles: ReturnType<typeof createStyles> }> = ({ name, styles }) => (
  <Svg viewBox="0 0 24 24" style={styles.sectionTitleIcon}>
    {iconPaths[name].map((path, index) => (
      <Path
        key={`${name}-${index}`}
        d={path}
        fill="none"
        stroke="#2563eb"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ))}
  </Svg>
);

const SectionTitle: React.FC<{
  section: ResumeSectionViewModel;
  styles: ReturnType<typeof createStyles>;
}> = ({ section, styles }) => (
  <View style={styles.sectionTitleWrap} wrap={false} minPresenceAhead={28}>
    <View style={styles.sectionTitleRow}>
      <PdfSectionIcon name={section.icon} styles={styles} />
      <Text style={styles.sectionTitleText}>{section.title}</Text>
    </View>
  </View>
);

const PersonalSection: React.FC<{
  section: PersonalSectionViewModel;
  styles: ReturnType<typeof createStyles>;
}> = ({ section, styles }) => (
  <View style={[styles.section, styles.personalBlock]}>
    <View style={styles.header} wrap={false}>
      <View style={styles.identity}>
        <Text style={styles.name}>{wrapResumePdfText(section.fullName, PERSONAL_LINE_UNITS)}</Text>
        <Text style={styles.title}>{wrapResumePdfText(section.jobTitle, PERSONAL_LINE_UNITS)}</Text>
      </View>
    </View>
    <View style={styles.contactRow}>
      {section.contacts.map((contact) => (
        <Text key={contact} style={styles.contactText}>
          {wrapResumePdfText(contact, BODY_LINE_UNITS)}
        </Text>
      ))}
    </View>
  </View>
);

const SummarySection: React.FC<{
  section: SummarySectionViewModel;
  styles: ReturnType<typeof createStyles>;
}> = ({ section, styles }) => (
  <View style={[styles.section, styles.summarySection]}>
    <SectionTitle section={section} styles={styles} />
    <Text style={styles.summaryText} orphans={2} widows={2}>
      {wrapResumePdfText(section.text, BODY_LINE_UNITS)}
    </Text>
  </View>
);

const TimelineSection: React.FC<{
  section: TimelineSectionViewModel;
  styles: ReturnType<typeof createStyles>;
}> = ({ section, styles }) => (
  <View style={styles.section}>
    <SectionTitle section={section} styles={styles} />
    {section.entries.map((entry) => (
      <View key={entry.id} style={styles.entry}>
        <View style={styles.entryHeader} wrap={false} minPresenceAhead={24}>
          <View style={styles.entryIdentity}>
            <Text style={styles.company}>{wrapResumePdfText(entry.heading, ENTRY_HEADING_LINE_UNITS)}</Text>
            {entry.subheading ? (
              <Text style={styles.role}>
                {wrapResumePdfText(entry.subheading, ENTRY_HEADING_LINE_UNITS)}
              </Text>
            ) : null}
          </View>
          {entry.dateRange ? <Text style={styles.date}>{entry.dateRange}</Text> : null}
        </View>
        {entry.lines.map((line, index) => (
          <Text key={`${entry.id}-line-${index}`} style={styles.description} orphans={2} widows={2}>
            {wrapResumePdfText(line, BODY_LINE_UNITS)}
          </Text>
        ))}
      </View>
    ))}
  </View>
);

const EducationSection: React.FC<{
  section: EducationSectionViewModel;
  styles: ReturnType<typeof createStyles>;
}> = ({ section, styles }) => (
  <View style={styles.section}>
    <SectionTitle section={section} styles={styles} />
    {section.entries.map((entry) => (
      <View key={entry.id} style={styles.entry} wrap={false}>
        <Text style={styles.company}>{wrapResumePdfText(entry.school, BODY_LINE_UNITS)}</Text>
        {entry.degree ? (
          <Text style={styles.degree}>{wrapResumePdfText(entry.degree, BODY_LINE_UNITS)}</Text>
        ) : null}
        {entry.year ? <Text style={styles.year}>{entry.year}</Text> : null}
      </View>
    ))}
  </View>
);

const SkillsSection: React.FC<{
  section: SkillsSectionViewModel;
  styles: ReturnType<typeof createStyles>;
}> = ({ section, styles }) => (
  <View style={styles.section}>
    <SectionTitle section={section} styles={styles} />
    {section.groups.map((group) => (
      <View key={group.name} style={styles.skillGroup} wrap={false}>
        <Text style={styles.skillGroupName}>{wrapResumePdfText(group.name, BODY_LINE_UNITS)}</Text>
        <Text style={styles.skillGroupKeywords}>
          {wrapResumePdfText(group.skills.join(section.separator), BODY_LINE_UNITS)}
        </Text>
      </View>
    ))}
  </View>
);

const CustomSection: React.FC<{
  section: CustomSectionViewModel;
  styles: ReturnType<typeof createStyles>;
}> = ({ section, styles }) => (
  <View style={styles.section}>
    <SectionTitle section={section} styles={styles} />
    {section.lines.map((line, index) => (
      <Text key={`${section.key}-${index}`} style={styles.customText} orphans={2} widows={2}>
        {wrapResumePdfText(line, BODY_LINE_UNITS)}
      </Text>
    ))}
  </View>
);

const renderSection = (section: ResumeSectionViewModel, styles: ReturnType<typeof createStyles>) => {
  switch (section.kind) {
    case 'personal':
      return <PersonalSection key={section.key} section={section} styles={styles} />;
    case 'summary':
      return <SummarySection key={section.key} section={section} styles={styles} />;
    case 'experience':
    case 'projects':
      return <TimelineSection key={section.key} section={section} styles={styles} />;
    case 'education':
      return <EducationSection key={section.key} section={section} styles={styles} />;
    case 'skills':
      return <SkillsSection key={section.key} section={section} styles={styles} />;
    case 'custom':
      return <CustomSection key={section.key} section={section} styles={styles} />;
  }
};

export interface ResumePDFProps {
  readonly viewModel: ResumeViewModel;
}

export const ResumePDF: React.FC<ResumePDFProps> = ({ viewModel }) => {
  const styles = createStyles(viewModel);
  const personal = viewModel.sections.find(
    (section): section is PersonalSectionViewModel => section.kind === 'personal',
  );
  const photoSize = viewModel.layout.photoSize * 0.75;
  const photoLeft =
    A4_PAGE_MARGIN_X_POINTS +
    viewModel.layout.photoPositionX * Math.max(0, CONTENT_WIDTH - photoSize);
  const photoTop =
    A4_PAGE_MARGIN_TOP_POINTS +
    viewModel.layout.photoPositionY * Math.max(0, CONTENT_HEIGHT - photoSize);

  return (
    <Document
      title={viewModel.documentTitle}
      author={viewModel.author}
      subject={`SmartResume ${viewModel.resumeVersionLabel} / ${viewModel.locale} / ${viewModel.templateVersion}`}
      keywords={`${viewModel.resumeVersionId}, ${viewModel.locale}, ${viewModel.templateVersion}`}
    >
      <Page size="A4" style={styles.page} wrap>
        <View style={styles.topBar} fixed />
        {personal?.photoUrl ? (
          <Image
            src={personal.photoUrl}
            style={{
              ...styles.photo,
              position: 'absolute',
              left: photoLeft,
              top: photoTop,
              width: photoSize,
              height: photoSize,
              borderRadius: photoSize / 2,
              zIndex: 2,
            }}
          />
        ) : null}
        {viewModel.sections.map((section) => renderSection(section, styles))}
      </Page>
    </Document>
  );
};
