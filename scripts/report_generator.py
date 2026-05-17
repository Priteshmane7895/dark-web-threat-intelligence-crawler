#!/usr/bin/env python3
import argparse
import json
import os
import sys
import tempfile
from datetime import datetime

# Third-party libraries
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, PageBreak
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt


def ensure_dir(path: str):
    dir_path = os.path.dirname(path)
    if dir_path:  # Only create directory if there's a directory path
        os.makedirs(dir_path, exist_ok=True)


def _filter_and_sort_websites(websites: list) -> list:
    # Keep only Critical and High; Critical first, then High; stable within
    if not websites:
        return []
    filtered = [s for s in websites if (s.get('threatLevel') or s.get('threat_level') or '').title() in ['High', 'Critical']]
    priority = {'Critical': 0, 'High': 1}
    filtered.sort(key=lambda s: priority.get((s.get('threatLevel') or s.get('threat_level') or 'High').title(), 99))
    return filtered


def build_charts(data: dict, out_dir: str) -> dict:
    paths = {}

    # Category pie chart
    categories = {}
    sites = _filter_and_sort_websites(data.get('websites', []))
    for site in sites:
        for cat in site.get('contentCategories', []) or [site.get('category') or 'General']:
            categories[cat] = categories.get(cat, 0) + 1
    if categories:
        labels = list(categories.keys())
        sizes = list(categories.values())
        fig, ax = plt.subplots(figsize=(5, 5))
        ax.pie(sizes, labels=labels, autopct='%1.1f%%', startangle=140)
        ax.axis('equal')
        pie_path = os.path.join(out_dir, 'categories_pie.png')
        fig.savefig(pie_path, bbox_inches='tight')
        plt.close(fig)
        paths['pie'] = pie_path

    # Threat bar chart
    levels = {'Critical': 0, 'High': 0}
    for site in sites:
        lvl = (site.get('threatLevel') or 'High').title()
        if lvl not in levels:
            levels[lvl] = 0
        levels[lvl] += 1
    fig, ax = plt.subplots(figsize=(6, 4))
    ax.bar(list(levels.keys()), list(levels.values()), color=['#dc2626', '#ea580c', '#d97706', '#16a34a', '#64748b'])
    ax.set_ylabel('Count')
    ax.set_title('Threat Level Distribution')
    bar_path = os.path.join(out_dir, 'threat_levels_bar.png')
    fig.savefig(bar_path, bbox_inches='tight')
    plt.close(fig)
    paths['bar'] = bar_path

    # Timeline (if provided); else synthetic by firstSeen
    timeline = {}
    for site in sites:
        dt = site.get('firstSeen') or site.get('first_seen') or datetime.utcnow().strftime('%Y-%m-%d')
        timeline[dt] = timeline.get(dt, 0) + 1
    dates = sorted(timeline.keys())
    counts = [timeline[d] for d in dates]
    if dates:
        fig, ax = plt.subplots(figsize=(7, 3))
        ax.plot(dates, counts, marker='o', color='#1e3a8a')
        ax.set_xticks(dates[::max(1, len(dates)//6)])
        ax.set_xticklabels(dates[::max(1, len(dates)//6)], rotation=45, ha='right')
        ax.set_ylabel('Sites')
        ax.set_title('Activity Over Time')
        timeline_path = os.path.join(out_dir, 'timeline.png')
        fig.savefig(timeline_path, bbox_inches='tight')
        plt.close(fig)
        paths['timeline'] = timeline_path

    return paths


def watermark_canvas(c: canvas.Canvas, text: str):
    c.saveState()
    c.setFont('Helvetica-Bold', 40)
    c.setFillColorRGB(0.1, 0.1, 0.1, alpha=0.08)
    c.translate(300, 400)
    c.rotate(30)
    c.drawCentredString(0, 0, text)
    c.restoreState()


# Helpers for consistent table widths within page margins
def _content_width(page_size=A4, left=40, right=40):
    return page_size[0] - left - right

def _two_col_widths(page_size=A4, left=40, right=40, left_ratio=0.22):
    cw = _content_width(page_size, left, right)
    left_w = int(cw * left_ratio)
    right_w = cw - left_w
    return [left_w, right_w]

def _summary_col_widths(page_size=A4, left=40, right=40):
    cw = _content_width(page_size, left, right)
    # Allocate a bit more width to Name and URL to prevent overflow
    ratios = [0.06, 0.28, 0.38, 0.10, 0.09, 0.09]
    widths = [int(cw * r) for r in ratios]
    # adjust rounding to match exactly cw
    diff = cw - sum(widths)
    if diff != 0:
        widths[-1] += diff
    return widths


def generate_pdf_single(site: dict, out_path: str):
    ensure_dir(out_path)
    doc = SimpleDocTemplate(out_path, pagesize=A4, leftMargin=40, rightMargin=40, topMargin=40, bottomMargin=40)
    styles = getSampleStyleSheet()
    url_style = ParagraphStyle('URL', parent=styles['Normal'], fontName='Helvetica', fontSize=9, wordWrap='CJK')
    cell_style = ParagraphStyle('Cell', parent=styles['Normal'], fontName='Helvetica', fontSize=9, leading=11, wordWrap='CJK')
    story = []

    # Professional header with institutional branding - CENTERED LAYOUT
    # Organization logo area (top left)
    logo_bar = Table([
        [
            Paragraph('<para align="left"><font color="#c7b8d6" size=10><b>Cyber Intelligence Division</b></font></para>', styles['Normal']),
            Paragraph('<para align="right"><font color="#ffffff" size=12><b>CONFIDENTIAL</b></font></para>', styles['Normal'])
        ]
    ], colWidths=_two_col_widths(A4, 40, 40))
    logo_bar.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#3a1b59')),
        ('TEXTCOLOR', (1,0), (1,0), colors.white),
        ('TEXTCOLOR', (0,0), (0,0), colors.white),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('INNERGRID', (0,0), (-1,-1), 0, colors.white),
        ('BOX', (0,0), (-1,-1), 0, colors.white)
    ]))
    story.append(logo_bar)
    
    # Add vertical space to center content on page
    story.append(Spacer(1, 100))
    
    # Main title (increase line spacing between possible wrapped lines)
    title = 'Single-Site Case File'
    single_title_style = ParagraphStyle('SingleTitle', parent=styles['Title'], leading=30, alignment=1)
    story.append(Paragraph(f'<para align="center"><font size=24 color="#4c1d95"><b>{title}</b></font></para>', single_title_style))
    # Revert previous spacer increase
    story.append(Spacer(1, 15))
    
    # Subtitle with increased line spacing and forced break before "Enforcement Use"
    case_subtitle_style = ParagraphStyle(
        'CaseSubtitle', parent=styles['Normal'], fontName='Helvetica',
        fontSize=14, leading=20, textColor=colors.HexColor('#6b7280'), alignment=1
    )
    story.append(Paragraph('Dark Web Threat Intelligence Analysis for Law<br/>Enforcement Use', case_subtitle_style))
    story.append(Spacer(1, 28))
    # Metadata table removed - content goes directly to main report sections
    story.append(Spacer(1, 20))

    # Basic Information Section (with Onion URL as first row inside the main table)
    story.append(Paragraph('<b>Basic Information</b>', styles['Heading2']))
    onion_url = site.get('onionUrl') or site.get('url') or 'N/A'
    fields_rows = [['Field', 'Value']]
    # Onion URL row
    if onion_url != 'N/A':
        fields_rows.append(['Onion URL', Paragraph(f'<link href="{onion_url}" color="blue">{onion_url}</link>', url_style)])
    else:
        fields_rows.append(['Onion URL', 'N/A'])
    # Remaining rows
    fields_rows.extend([
        ['Category', Paragraph(', '.join(site.get('contentCategories') or [site.get('category') or 'General']), cell_style)],
        ['Threat Level', Paragraph(site.get('threatLevel') or 'Unknown', cell_style)],
        ['Status', Paragraph(site.get('status') or 'Unknown', cell_style)],
        ['Description', Paragraph(site.get('description') or 'Auto-summary unavailable', cell_style)],
        ['First Seen', Paragraph(site.get('firstSeen') or site.get('first_seen') or 'Unknown', cell_style)],
        ['Last Active', Paragraph(site.get('lastSeen') or site.get('last_active') or 'Unknown', cell_style)],
        ['Hosting', Paragraph(site.get('hosting') or 'Unknown', cell_style)],
        ['Technology', Paragraph(site.get('technology') or 'Unknown', cell_style)],
        ['LE Relevance', Paragraph('Yes' if site.get('lawEnforcementRelevant') else 'No', cell_style)]
    ])

    table = Table(fields_rows, colWidths=_two_col_widths(A4, 40, 40))
    table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.lightgrey),  # header row
        ('TEXTCOLOR', (0,0), (-1,0), colors.black),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('FONTNAME', (0,0), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0,0), (-1, -1), 10),
        ('GRID', (0,0), (-1,-1), 0.25, colors.grey),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.whitesmoke, colors.white]),
        ('VALIGN', (0,0), (-1,-1), 'TOP')
    ]))
    table.hAlign = 'CENTER'
    story.append(table)
    story.append(Spacer(1, 20))

    # Hosting Details Section
    hosting_details = site.get('hostingDetails')
    if hosting_details:
        story.append(Paragraph('<b>Hosting Details</b>', styles['Heading2']))
        hosting_fields = [
            ['Provider', hosting_details.get('provider', 'Unknown')],
            ['Uptime', hosting_details.get('uptime', 'Unknown')],
            ['Location', hosting_details.get('location', 'Unknown')],
            ['Technology', hosting_details.get('technology', 'Unknown')],
            ['Notes', hosting_details.get('notes', 'None')]
        ]
        
        hosting_table = Table(hosting_fields, colWidths=[120, 360])
        hosting_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.lightblue),
            ('TEXTCOLOR', (0,0), (-1,0), colors.black),
            ('ALIGN', (0,0), (-1,-1), 'LEFT'),
            ('FONTNAME', (0,0), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0,0), (-1, -1), 10),
            ('GRID', (0,0), (-1,-1), 0.25, colors.grey),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.whitesmoke, colors.white]),
            ('VALIGN', (0,0), (-1,-1), 'TOP')
        ]))
        story.append(hosting_table)
        story.append(Spacer(1, 20))

    # Threat Actor Profiles Section
    threat_actors = site.get('threatActorProfiles', [])
    if threat_actors:
        story.append(Paragraph('<b>Threat Actor Profiles</b>', styles['Heading2']))
        for actor in threat_actors:
            story.append(Paragraph(f'<b>Alias:</b> {actor.get("alias", "Unknown")}', styles['Normal']))
            story.append(Paragraph(f'<b>Reputation Score:</b> {actor.get("reputationScore", "N/A")}/100', styles['Normal']))
            story.append(Paragraph(f'<b>Active Since:</b> {actor.get("activeSince", "Unknown")}', styles['Normal']))
            story.append(Paragraph(f"<b>Specialties:</b> {', '.join(actor.get('specialties', []))}", styles['Normal']))
            story.append(Paragraph(f'<b>Description:</b> {actor.get("description", "No description available")}', styles['Normal']))
            if actor.get('pgpKey'):
                story.append(Paragraph(f'<b>PGP Key:</b> {actor.get("pgpKey")}', styles['Normal']))
            story.append(Spacer(1, 10))
        story.append(Spacer(1, 10))

    # Law Enforcement Relevance Section
    le_relevance = site.get('lawEnforcementRelevance')
    if le_relevance:
        story.append(Paragraph('<b>Law Enforcement Relevance</b>', styles['Heading2']))
        story.append(Paragraph(f'<b>Priority:</b> {le_relevance.get("priority", "Unknown")}', styles['Normal']))
        
        reasons = le_relevance.get('reasons', [])
        if reasons:
            story.append(Paragraph('<b>Reasons:</b>', styles['Normal']))
            for reason in reasons:
                story.append(Paragraph(f'• {reason}', styles['Normal']))
        
        evidence_types = le_relevance.get('evidenceTypes', [])
        if evidence_types:
            story.append(Paragraph(f"<b>Evidence Types:</b> {', '.join(evidence_types)}", styles['Normal']))
        
        jurisdiction = le_relevance.get('jurisdiction', [])
        if jurisdiction:
            story.append(Paragraph(f"<b>Jurisdiction:</b> {', '.join(jurisdiction)}", styles['Normal']))
        
        story.append(Spacer(1, 20))

    # Screenshots and Recommended Actions removed per requirements

    def on_page(c, d):
        # White background
        c.setFillColor(colors.white)
        c.rect(0, 0, A4[0], A4[1], fill=1)
        
        watermark_canvas(c, 'Confidential – Dark Web Intelligence')
        c.setFont('Helvetica', 8)
        c.setFillColor(colors.grey)
        c.drawRightString(A4[0]-40, 20, f'Generated {datetime.utcnow().isoformat()} | DW Threat Intel')

    doc.build(story, onFirstPage=on_page, onLaterPages=on_page)


def generate_pdf_aggregate(data: dict, out_path: str, charts: dict):
    ensure_dir(out_path)
    doc = SimpleDocTemplate(out_path, pagesize=A4, leftMargin=40, rightMargin=40, topMargin=40, bottomMargin=40)
    styles = getSampleStyleSheet()
    url_style = ParagraphStyle('URL', parent=styles['Normal'], fontName='Helvetica', fontSize=8, wordWrap='CJK', textColor=colors.white)
    cell_style = ParagraphStyle('Cell', parent=styles['Normal'], fontName='Helvetica', fontSize=11, leading=13, wordWrap='CJK')
    story = []

    # Professional cover page with institutional branding - CENTERED LAYOUT
    # Organization logo area (top left)
    logo_bar = Table([
        [
            Paragraph('<para align="left"><font color="#4c1d95" size=16><b>GH</b></font></para>', styles['Normal']),
            Paragraph('<para align="right"><font color="#ffffff" size=12><b>CONFIDENTIAL</b></font></para>', styles['Normal'])
        ]
    ], colWidths=_two_col_widths(A4, 40, 40))
    logo_bar.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#4c1d95')),
        ('TEXTCOLOR', (1,0), (1,0), colors.white),
        ('TEXTCOLOR', (0,0), (0,0), colors.white),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('INNERGRID', (0,0), (-1,-1), 0, colors.white),
        ('BOX', (0,0), (-1,-1), 0, colors.white)
    ]))
    story.append(logo_bar)
    
    # Add vertical space to center content on page
    story.append(Spacer(1, 80))
    
    # Main title (increase line spacing between wrapped lines)
    cover_title_style = ParagraphStyle('CoverTitle', parent=styles['Title'], leading=34, alignment=1)
    title_para = Paragraph('<para align="center"><font size=28 color="#6a0dad"><b>DARK WEB THREAT INTELLIGENCE CRAWLER REPORT</b></font></para>', cover_title_style)
    story.append(title_para)
    # Revert previous spacer increase; keep default separation under title
    story.append(Spacer(1, 15))
    
    # Subtitle with increased line spacing and forced break before "Enforcement Use"
    cover_subtitle_style = ParagraphStyle(
        'CoverSubtitle', parent=styles['Normal'], fontName='Helvetica-Oblique',
        fontSize=16, leading=22, textColor=colors.HexColor('#6b7280'), alignment=1
    )
    subtitle_para = Paragraph('Automated Dark Web Monitoring and Cyber Threat Analysis for Law<br/>Enforcement Use', cover_subtitle_style)
    story.append(subtitle_para)
    # Increase spacing under subtitle for clearer separation
    story.append(Spacer(1, 36))

    # Decorative divider line
    divider = Table([[""]], colWidths=[_content_width(A4, 40, 40)])
    divider.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#c0c0c0')),
        ('LINEBELOW', (0,0), (-1,-1), 0, colors.white),
        ('TOPPADDING', (0,0), (-1,-1), 1),
        ('BOTTOMPADDING', (0,0), (-1,-1), 1)
    ]))
    story.append(divider)
    story.append(Spacer(1, 20))

    # Institutional Information Section
    # Use Paragraph for proper wrapping inside cells
    institutional_data = [
        [Paragraph('<b>Prepared by:</b>', ParagraphStyle('Lbl', parent=styles['Normal'], textColor=colors.HexColor('#6a0dad'))), Paragraph('GH Raisoni College of Engineering and Management, Pune', cell_style)],
        [Paragraph('<b>Under Guidance of:</b>', ParagraphStyle('Lbl2', parent=styles['Normal'], textColor=colors.HexColor('#6a0dad'))), Paragraph('Mrs. Rupali Parte', cell_style)],
        [Paragraph('<b>Developed by:</b>', ParagraphStyle('Lbl3', parent=styles['Normal'], textColor=colors.HexColor('#6a0dad'))), Paragraph('Pritesh Mane, Krushna Wanave, Atharv Meher', cell_style)],
    ]

    institutional_table = Table(institutional_data, colWidths=[2.4*inch, _content_width(A4, 40, 40) - 2.4*inch])
    institutional_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (0,-1), colors.HexColor('#f3f4f6')),
        ('BACKGROUND', (1,0), (1,-1), colors.white),
        ('TEXTCOLOR', (0,0), (0,-1), colors.HexColor('#6a0dad')),
        ('TEXTCOLOR', (1,0), (1,-1), colors.HexColor('#374151')),
        ('FONTNAME', (0,0), (-1,-1), 'Helvetica-Bold'),
        ('FONTSIZE', (0,0), (-1,-1), 12),
        ('ALIGN', (0,0), (0,-1), 'LEFT'),
        ('ALIGN', (1,0), (1,-1), 'LEFT'),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('GRID', (0,0), (-1,-1), 1, colors.HexColor('#e5e7eb')),
        ('VALIGN', (0,0), (-1,-1), 'TOP')
    ]))
    story.append(institutional_table)
    story.append(Spacer(1, 24))

    # Remove emoji graphic to avoid unsupported font rendering as squares

    # Footer: divider + two-column layout (left note, right report id)
    footer_divider = Table([[""]], colWidths=[_content_width(A4, 40, 40)])
    footer_divider.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#e5e7eb')),
        ('TOPPADDING', (0,0), (-1,-1), 0.4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 0.4)
    ]))
    story.append(footer_divider)
    story.append(Spacer(1, 8))

    footer = Table([
        [
            Paragraph('<para align="left"><i><font size=9 color="#6b7280">This document contains confidential cyber intelligence information intended solely for authorized law enforcement and cybersecurity professionals.</font></i></para>', styles['Normal']),
            Paragraph('<para align="right"><font size=10 color="#6a0dad"><b>Report ID: DW-TIC/2025/INTEL-01</b></font></para>', styles['Normal'])
        ]
    ], colWidths=_two_col_widths(A4, 40, 40))
    footer.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP')
    ]))
    story.append(footer)
    story.append(Spacer(1, 40))

    # Metadata table removed - content goes directly to main report sections

    # Executive Summary
    story.append(Paragraph('<b>Executive Summary</b>', styles['Heading2']))
    filtered_sites = _filter_and_sort_websites(data.get('websites', []))
    total = len(filtered_sites)
    levels = {'Critical':0, 'High':0}
    for s in filtered_sites:
        lvl = (s.get('threatLevel') or 'High').title()
        levels[lvl] = levels.get(lvl,0)+1
    story.append(Paragraph(f'Total sites analyzed: <b>{total}</b>', styles['Normal']))
    story.append(Paragraph('Threat breakdown: ' + ', '.join([f"{k}: {v}" for k,v in levels.items()]), styles['Normal']))
    story.append(Spacer(1, 8))
    if 'pie' in charts:
        story.append(Image(charts['pie'], width=3.5*inch, height=3.5*inch))
    if 'bar' in charts:
        story.append(Image(charts['bar'], width=4.5*inch, height=3*inch))
    if 'timeline' in charts:
        story.append(Image(charts['timeline'], width=5.5*inch, height=2.5*inch))
    story.append(PageBreak())

    # Detailed per-category sections with clickable URLs
    categories = {}
    for site in filtered_sites:
        cats = site.get('contentCategories') or [site.get('category') or 'General']
        for c in cats:
            categories.setdefault(c, []).append(site)

    for cat, sites in categories.items():
        story.append(Paragraph(f'<b>{cat} - Detailed Analysis</b>', styles['Heading2']))
        
        # Summary table with clickable URLs (with numbering and blue links)
        rows = [["#", "Site Name", "Onion URL", "Threat Level", "Status", "LE Relevant"]]
        for idx, s in enumerate(sites[:20], start=1):  # Show more sites
            onion_url = s.get('onionUrl') or s.get('url') or ''
            site_name_full = s.get('name', 'Unknown')
            threat_level = s.get('threatLevel') or 'Low'
            status = s.get('status', 'Unknown')
            le_relevant = 'Yes' if s.get('lawEnforcementRelevant') else 'No'
            url_para = Paragraph(f'<link href="{onion_url}" color="blue">{onion_url}</link>', url_style) if onion_url else Paragraph('', url_style)
            name_para = Paragraph(site_name_full, ParagraphStyle('NameCell', parent=cell_style, wordWrap='CJK'))
            rows.append([str(idx), name_para, url_para, threat_level, status, le_relevant])
        
        table = Table(rows, colWidths=_summary_col_widths(A4, 40, 40))
        table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.lightgrey),
            ('GRID', (0,0), (-1,-1), 0.25, colors.grey),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.whitesmoke, colors.white]),
            ('FONTSIZE', (0,0), (-1,-1), 9),
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
            ('WORDWRAP', (0,0), (-1,-1), 'CJK'),
            ('LEFTPADDING', (0,0), (-1,-1), 6),
            ('RIGHTPADDING', (0,0), (-1,-1), 6)
        ]))
        story.append(table)
        story.append(Spacer(1, 15))
        
        # Individual case files for high-priority sites (full details, without screenshots/recommendations)
        for idx, site in enumerate(sites[:5], start=1):  # Limit per category
            story.append(Paragraph(f'<b>Case File {idx}: {site.get("name", "Unknown")}</b>', styles['Heading3']))
            story.append(Spacer(1, 8))

            # Basic Information Table (with header row and Onion URL as first row)
            onion_url = site.get('onionUrl') or site.get('url') or 'N/A'
            fields_rows = [['Field', 'Value']]
            if onion_url != 'N/A':
                fields_rows.append(['Onion URL', Paragraph(f'<link href="{onion_url}" color="blue">{onion_url}</link>', url_style)])
            else:
                fields_rows.append(['Onion URL', 'N/A'])
            fields_rows.extend([
                ['Category', ', '.join(site.get('contentCategories') or [site.get('category') or 'General'])],
                ['Threat Level', site.get('threatLevel') or 'Unknown'],
                ['Status', site.get('status') or 'Unknown'],
                ['Description', site.get('description') or 'Auto-summary unavailable'],
                ['First Seen', site.get('firstSeen') or site.get('first_seen') or 'Unknown'],
                ['Last Active', site.get('lastSeen') or site.get('last_active') or 'Unknown'],
                ['Hosting', site.get('hosting') or 'Unknown'],
                ['Technology', site.get('technology') or 'Unknown'],
                ['LE Relevance', 'Yes' if site.get('lawEnforcementRelevant') else 'No']
            ])
            table = Table(fields_rows, colWidths=_two_col_widths(A4, 40, 40))
            table.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,0), colors.lightgrey),  # header row
                ('TEXTCOLOR', (0,0), (-1,0), colors.black),
                ('ALIGN', (0,0), (-1,-1), 'LEFT'),
                ('FONTNAME', (0,0), (-1, -1), 'Helvetica'),
                ('FONTSIZE', (0,0), (-1, -1), 10),
                ('GRID', (0,0), (-1,-1), 0.25, colors.grey),
                ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.whitesmoke, colors.white]),
                ('VALIGN', (0,0), (-1,-1), 'TOP')
            ]))
            table.hAlign = 'CENTER'
            story.append(table)
            story.append(Spacer(1, 10))

            # Hosting Details
            hosting_details = site.get('hostingDetails')
            if hosting_details:
                story.append(Paragraph('<b>Hosting Details</b>', styles['Heading3']))
                hosting_fields = [
                    ['Provider', hosting_details.get('provider', 'Unknown')],
                    ['Uptime', hosting_details.get('uptime', 'Unknown')],
                    ['Location', hosting_details.get('location', 'Unknown')],
                    ['Technology', hosting_details.get('technology', 'Unknown')],
                    ['Notes', hosting_details.get('notes', 'None')]
                ]
                hosting_table = Table(hosting_fields, colWidths=_two_col_widths(A4, 40, 40))
                hosting_table.setStyle(TableStyle([
                    ('BACKGROUND', (0,0), (-1,0), colors.lightblue),
                    ('TEXTCOLOR', (0,0), (-1,0), colors.black),
                    ('ALIGN', (0,0), (-1,-1), 'LEFT'),
                    ('FONTNAME', (0,0), (-1, -1), 'Helvetica'),
                    ('FONTSIZE', (0,0), (-1, -1), 10),
                    ('GRID', (0,0), (-1,-1), 0.25, colors.grey),
                    ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.whitesmoke, colors.white]),
                    ('VALIGN', (0,0), (-1,-1), 'TOP')
                ]))
                hosting_table.hAlign = 'CENTER'
                story.append(hosting_table)
                story.append(Spacer(1, 10))

            # Threat Actor Profiles
            threat_actors = site.get('threatActorProfiles', [])
            if threat_actors:
                story.append(Paragraph('<b>Threat Actor Profiles</b>', styles['Heading3']))
                for actor in threat_actors:
                    story.append(Paragraph(f"<b>Alias:</b> {actor.get('alias', 'Unknown')}", styles['Normal']))
                    story.append(Paragraph(f"<b>Reputation Score:</b> {actor.get('reputationScore', 'N/A')}/100", styles['Normal']))
                    story.append(Paragraph(f"<b>Active Since:</b> {actor.get('activeSince', 'Unknown')}", styles['Normal']))
                    story.append(Paragraph(f"<b>Specialties:</b> {', '.join(actor.get('specialties', []))}", styles['Normal']))
                    story.append(Paragraph(f"<b>Description:</b> {actor.get('description', 'No description available')}", styles['Normal']))
                    if actor.get('pgpKey'):
                        story.append(Paragraph(f"<b>PGP Key:</b> {actor.get('pgpKey')}", styles['Normal']))
                    story.append(Spacer(1, 6))
                story.append(Spacer(1, 10))

            # Law Enforcement Relevance
            le_relevance = site.get('lawEnforcementRelevance')
            if le_relevance:
                story.append(Paragraph('<b>Law Enforcement Relevance</b>', styles['Heading3']))
                story.append(Paragraph(f"<b>Priority:</b> {le_relevance.get('priority', 'Unknown')}", styles['Normal']))
                reasons = le_relevance.get('reasons', [])
                if reasons:
                    story.append(Paragraph('<b>Reasons:</b>', styles['Normal']))
                    for reason in reasons:
                        story.append(Paragraph(f'• {reason}', styles['Normal']))
                evidence_types = le_relevance.get('evidenceTypes', [])
                if evidence_types:
                    story.append(Paragraph(f"<b>Evidence Types:</b> {', '.join(evidence_types)}", styles['Normal']))
                jurisdiction = le_relevance.get('jurisdiction', [])
                if jurisdiction:
                    story.append(Paragraph(f"<b>Jurisdiction:</b> {', '.join(jurisdiction)}", styles['Normal']))
                story.append(Spacer(1, 10))

            # Screenshots and Recommended Actions removed per requirements
            story.append(Spacer(1, 15))
        
        story.append(Spacer(1, 15))

    # Global Recommendations removed per requirements

    def on_page(c, d):
        # White background for all pages
        c.setFillColor(colors.white)
        c.rect(0, 0, A4[0], A4[1], fill=1)
        
        watermark_canvas(c, 'Confidential – Dark Web Intelligence')
        c.setFont('Helvetica', 8)
        c.setFillColor(colors.grey)
        c.drawRightString(A4[0]-40, 20, f'Generated {datetime.utcnow().isoformat()} | DW Threat Intel')

    doc.build(story, onFirstPage=on_page, onLaterPages=on_page)


def generate_docx_single(site: dict, out_path: str):
    ensure_dir(out_path)
    doc = Document()
    doc.add_heading('Single-Site Case File', level=1)
    p = doc.add_paragraph('Confidential – Dark Web Intelligence')
    p.runs[0].bold = True

    table = doc.add_table(rows=0, cols=2)
    table.style = 'Light Grid'
    fields = [
        ('Onion URL', site.get('onionUrl') or site.get('url') or 'N/A'),
        ('Category', ', '.join(site.get('contentCategories') or [site.get('category') or 'General'])),
        ('Threat Level', site.get('threatLevel') or 'Unknown'),
        ('Description', site.get('description') or 'Auto-summary unavailable'),
        ('First Seen', site.get('firstSeen') or 'Unknown'),
        ('Last Active', site.get('lastSeen') or 'Unknown'),
        ('Hosting', site.get('hosting') or 'Unknown'),
        ('Technology', site.get('technology') or 'Unknown'),
        ('LE Relevance', 'Yes' if site.get('lawEnforcementRelevant') else 'No'),
    ]
    for idx, (k, v) in enumerate(fields):
        row_cells = table.add_row().cells
        row_cells[0].text = k
        # Contrast-aware styling for Onion URL row
        if idx == 0 and isinstance(v, str) and v.startswith('http'):
            run = row_cells[1].paragraphs[0].add_run(v)
            run.font.color.rgb = RGBColor(255, 255, 255)
            # Dark background for URL cell
            tcPr = row_cells[1]._tc.get_or_add_tcPr()
            shd = tcPr.get_or_add_shd()
            shd.val = 'clear'
            shd.fill = '333333'
        else:
            row_cells[1].text = str(v)

    doc.add_heading('Recommended Actions', level=2)
    for r in site.get('recommendedActions') or [
        'Monitor for activity and new listings',
        'Trace cryptocurrency wallets if present',
        'Consider infiltration of communication channels',
        'Preserve evidence with chain of custody']:
        doc.add_paragraph(r, style='List Bullet')

    doc.save(out_path)


def generate_docx_aggregate(data: dict, out_path: str, charts: dict):
    ensure_dir(out_path)
    doc = Document()
    doc.add_heading('Dark Web Threat Intelligence Report', level=1)
    doc.add_paragraph('For Law Enforcement Use Only').runs[0].bold = True

    # Executive summary
    filtered_sites = _filter_and_sort_websites(data.get('websites', []))
    total = len(filtered_sites)
    levels = {'Critical':0, 'High':0}
    for s in filtered_sites:
        lvl = (s.get('threatLevel') or 'High').title()
        levels[lvl] = levels.get(lvl,0)+1
    doc.add_heading('Executive Summary', level=2)
    doc.add_paragraph(f'Total sites analyzed: {total}')
    doc.add_paragraph('Threat breakdown: ' + ', '.join([f"{k}: {v}" for k,v in levels.items()]))

    # Charts
    for key in ['pie', 'bar', 'timeline']:
        if key in charts:
            doc.add_picture(charts[key], width=Inches(5.5))

    # Categories
    categories = {}
    for site in filtered_sites:
        cats = site.get('contentCategories') or [site.get('category') or 'General']
        for c in cats:
            categories.setdefault(c, []).append(site)
    for cat, sites in categories.items():
        doc.add_heading(cat, level=2)
        table = doc.add_table(rows=1, cols=3)
        table.style = 'Light Grid'
        hdr = table.rows[0].cells
        hdr[0].text = 'URL'
        hdr[1].text = 'Threat'
        hdr[2].text = 'Description'
        for s in sites[:15]:
            row = table.add_row().cells
            url_val = s.get('onionUrl') or s.get('url') or ''
            # Dark background for URL cell with light text
            if url_val:
                run = row[0].paragraphs[0].add_run(url_val)
                run.font.size = Pt(9)
                run.font.color.rgb = RGBColor(255, 255, 255)
                tcPr = row[0]._tc.get_or_add_tcPr()
                shd = tcPr.get_or_add_shd()
                shd.val = 'clear'
                shd.fill = '333333'
            row[1].text = s.get('threatLevel') or 'Low'
            desc = s.get('description') or ''
            row[2].text = desc

    # Recommendations
    doc.add_heading('Recommendations', level=2)
    doc.add_paragraph('Takedown priorities: Critical and High threat marketplaces and ransomware sites', style='List Bullet')
    doc.add_paragraph('Monitoring: Forums and medium-risk sites for emerging threats', style='List Bullet')
    doc.add_paragraph('Forensics: Trace wallets, capture communications, and preserve evidence', style='List Bullet')

    doc.save(out_path)


def main():
    parser = argparse.ArgumentParser(description='Generate Dark Web Threat Intelligence reports')
    parser.add_argument('--mode', choices=['single', 'aggregate'], required=True)
    parser.add_argument('--format', choices=['pdf', 'docx'], required=True)
    parser.add_argument('--input', required=True, help='Path to input JSON')
    parser.add_argument('--output', required=True, help='Path to output file')
    args = parser.parse_args()

    with open(args.input, 'r', encoding='utf-8') as f:
        data = json.load(f)

    tmpdir = tempfile.mkdtemp(prefix='dwti-')
    charts = build_charts(data if args.mode == 'aggregate' else {'websites':[data]}, tmpdir)

    if args.mode == 'single':
        if args.format == 'pdf':
            generate_pdf_single(data, args.output)
        else:
            generate_docx_single(data, args.output)
    else:
        if args.format == 'pdf':
            generate_pdf_aggregate(data, args.output, charts)
        else:
            generate_docx_aggregate(data, args.output, charts)

    print(json.dumps({'ok': True, 'output': args.output}))


if __name__ == '__main__':
    main()



