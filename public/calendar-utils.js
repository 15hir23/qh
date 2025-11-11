// Calendar Integration Utilities for QHOP
// Supports iCal and Google Calendar export

class CalendarIntegration {
    // Generate iCal format (.ics file)
    static generateICal(booking) {
        const { service, date, time, guest, room, notes, location } = booking;
        
        // Parse date and time
        const bookingDateTime = new Date(`${date}T${time}`);
        const endDateTime = new Date(bookingDateTime);
        endDateTime.setMinutes(endDateTime.getMinutes() + (service.duration || 60));
        
        // Format dates for iCal (YYYYMMDDTHHMMSSZ)
        const formatDate = (date) => {
            return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
        };
        
        const uid = `qhop-booking-${booking.id}@elmshirehotel.com`;
        const dtstamp = formatDate(new Date());
        const dtstart = formatDate(bookingDateTime);
        const dtend = formatDate(endDateTime);
        
        const ical = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//QHOP//Elmshire Hotel//EN',
            'CALSCALE:GREGORIAN',
            'METHOD:PUBLISH',
            'BEGIN:VEVENT',
            `UID:${uid}`,
            `DTSTAMP:${dtstamp}`,
            `DTSTART:${dtstart}`,
            `DTEND:${dtend}`,
            `SUMMARY:${service.name || 'Spa Treatment'}`,
            `DESCRIPTION:${service.description || ''}${notes ? '\\n\\nNotes: ' + notes : ''}`,
            `LOCATION:${location || 'Spa Reception, Elmshire Hotel'}`,
            `STATUS:CONFIRMED`,
            `SEQUENCE:0`,
            'END:VEVENT',
            'END:VCALENDAR'
        ].join('\r\n');
        
        return ical;
    }
    
    // Download iCal file
    static downloadICal(booking) {
        const icalContent = this.generateICal(booking);
        const blob = new Blob([icalContent], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `booking-${booking.id}.ics`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
    
    // Generate Google Calendar URL
    static generateGoogleCalendarUrl(booking) {
        const { service, date, time, guest, room, notes, location } = booking;
        
        const bookingDateTime = new Date(`${date}T${time}`);
        const endDateTime = new Date(bookingDateTime);
        endDateTime.setMinutes(endDateTime.getMinutes() + (service.duration || 60));
        
        const formatDate = (date) => {
            return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
        };
        
        const params = new URLSearchParams({
            action: 'TEMPLATE',
            text: service.name || 'Spa Treatment',
            dates: `${formatDate(bookingDateTime)}/${formatDate(endDateTime)}`,
            details: `${service.description || ''}${notes ? '\n\nNotes: ' + notes : ''}`,
            location: location || 'Spa Reception, Elmshire Hotel',
            sf: 'true',
            output: 'xml'
        });
        
        return `https://calendar.google.com/calendar/render?${params.toString()}`;
    }
    
    // Open Google Calendar in new window
    static openGoogleCalendar(booking) {
        const url = this.generateGoogleCalendarUrl(booking);
        window.open(url, '_blank');
    }
}

// Booking Ticket Generator
class BookingTicket {
    static generateTicket(booking) {
        const { service, date, time, guest, room, therapist, notes, id, status } = booking;
        
        const ticket = {
            id,
            bookingId: id,
            guest: {
                name: guest.name || guest.guestName,
                room: room || guest.room
            },
            service: {
                name: service.name,
                duration: service.duration,
                price: service.price
            },
            appointment: {
                date,
                time,
                therapist: therapist?.name || 'TBA'
            },
            notes: notes || '',
            status,
            qrCode: `BOOKING-${id}`,
            createdAt: booking.createdAt || new Date().toISOString()
        };
        
        return ticket;
    }
    
    static downloadTicket(booking) {
        const ticket = this.generateTicket(booking);
        const ticketHtml = this.generateTicketHTML(ticket);
        
        const blob = new Blob([ticketHtml], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `booking-ticket-${booking.id}.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
    
    static generateTicketHTML(ticket) {
        return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Booking Ticket - ${ticket.id}</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background: #f5f5f5;
        }
        .ticket {
            background: white;
            border-radius: 12px;
            padding: 30px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        }
        .ticket-header {
            text-align: center;
            border-bottom: 2px solid #ec4899;
            padding-bottom: 20px;
            margin-bottom: 20px;
        }
        .ticket-header h1 {
            margin: 0;
            color: #ec4899;
            font-size: 24px;
        }
        .ticket-info {
            margin: 20px 0;
        }
        .ticket-info-row {
            display: flex;
            justify-content: space-between;
            padding: 10px 0;
            border-bottom: 1px solid #eee;
        }
        .ticket-info-label {
            font-weight: bold;
            color: #666;
        }
        .ticket-qr {
            text-align: center;
            margin: 30px 0;
            padding: 20px;
            background: #f9f9f9;
            border-radius: 8px;
        }
        .ticket-qr-code {
            font-size: 48px;
            font-family: monospace;
            margin: 10px 0;
        }
        .ticket-footer {
            text-align: center;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #eee;
            color: #999;
            font-size: 12px;
        }
    </style>
</head>
<body>
    <div class="ticket">
        <div class="ticket-header">
            <h1>Elmshire Hotel</h1>
            <p>Spa & Wellness Booking Ticket</p>
        </div>
        
        <div class="ticket-info">
            <div class="ticket-info-row">
                <span class="ticket-info-label">Booking ID:</span>
                <span>${ticket.id}</span>
            </div>
            <div class="ticket-info-row">
                <span class="ticket-info-label">Guest:</span>
                <span>${ticket.guest.name}</span>
            </div>
            <div class="ticket-info-row">
                <span class="ticket-info-label">Room:</span>
                <span>${ticket.guest.room}</span>
            </div>
            <div class="ticket-info-row">
                <span class="ticket-info-label">Service:</span>
                <span>${ticket.service.name}</span>
            </div>
            <div class="ticket-info-row">
                <span class="ticket-info-label">Date:</span>
                <span>${new Date(ticket.appointment.date).toLocaleDateString()}</span>
            </div>
            <div class="ticket-info-row">
                <span class="ticket-info-label">Time:</span>
                <span>${ticket.appointment.time}</span>
            </div>
            <div class="ticket-info-row">
                <span class="ticket-info-label">Duration:</span>
                <span>${ticket.service.duration} minutes</span>
            </div>
            <div class="ticket-info-row">
                <span class="ticket-info-label">Therapist:</span>
                <span>${ticket.appointment.therapist}</span>
            </div>
            ${ticket.notes ? `
            <div class="ticket-info-row">
                <span class="ticket-info-label">Notes:</span>
                <span>${ticket.notes}</span>
            </div>
            ` : ''}
            <div class="ticket-info-row">
                <span class="ticket-info-label">Status:</span>
                <span style="color: ${ticket.status === 'confirmed' ? '#10b981' : '#666'}">${ticket.status.toUpperCase()}</span>
            </div>
        </div>
        
        <div class="ticket-qr">
            <div style="font-weight: bold; margin-bottom: 10px;">Scan for Details</div>
            <div class="ticket-qr-code">${ticket.qrCode}</div>
        </div>
        
        <div class="ticket-footer">
            <p>Please arrive 10 minutes before your appointment</p>
            <p>Elmshire Hotel Spa Reception</p>
            <p>Generated on ${new Date(ticket.createdAt).toLocaleString()}</p>
        </div>
    </div>
</body>
</html>
        `;
    }
}

// Make available globally
window.QHopCalendar = CalendarIntegration;
window.QHopTicket = BookingTicket;

