/**
 * Create Calendar Event Tool
 * Creates calendar events via OpenClaw
 */

import type { OpenClawClient } from '../openclaw-client.js';
import type { CreateCalendarEventParams } from '../types.js';

/**
 * Input schema for create_calendar_event tool
 */
export const CreateCalendarEventInputSchema = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Event title',
    },
    description: {
      type: 'string',
      description: 'Event description (optional)',
    },
    startTime: {
      type: 'string',
      description: 'Event start time in ISO 8601 format (e.g., 2024-01-15T10:00:00Z)',
    },
    endTime: {
      type: 'string',
      description: 'Event end time in ISO 8601 format (optional)',
    },
    location: {
      type: 'string',
      description: 'Event location (optional)',
    },
    attendees: {
      type: 'array',
      items: {
        type: 'string',
      },
      description: 'List of attendee email addresses (optional)',
    },
    reminder: {
      type: 'number',
      description: 'Reminder time in minutes before the event (optional)',
    },
  },
  required: ['title', 'startTime'],
};

/**
 * Validate ISO 8601 date string
 */
function isValidISODate(dateString: string): boolean {
  const date = new Date(dateString);
  return !isNaN(date.getTime()) && date.toISOString() === dateString;
}

/**
 * Execute the create_calendar_event tool
 */
export async function executeCreateCalendarEvent(
  client: OpenClawClient,
  args: CreateCalendarEventParams
) {
  try {
    // Validate required fields
    if (!args.title || args.title.trim() === '') {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ error: 'Event title is required' }, null, 2),
          },
        ],
        isError: true,
      };
    }

    if (!args.startTime) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ error: 'Start time is required' }, null, 2),
          },
        ],
        isError: true,
      };
    }

    // Validate date format
    if (!isValidISODate(args.startTime)) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              { error: 'Start time must be in valid ISO 8601 format' },
              null,
              2
            ),
          },
        ],
        isError: true,
      };
    }

    if (args.endTime && !isValidISODate(args.endTime)) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              { error: 'End time must be in valid ISO 8601 format' },
              null,
              2
            ),
          },
        ],
        isError: true,
      };
    }

    // Validate date logic
    if (args.endTime) {
      const startDate = new Date(args.startTime);
      const endDate = new Date(args.endTime);
      if (endDate <= startDate) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                { error: 'End time must be after start time' },
                null,
                2
              ),
            },
          ],
          isError: true,
        };
      }
    }

    // Validate attendees format
    if (args.attendees && args.attendees.length > 0) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      for (const attendee of args.attendees) {
        if (!emailRegex.test(attendee)) {
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(
                  { error: `Invalid email format: ${attendee}` },
                  null,
                  2
                ),
              },
            ],
            isError: true,
          };
        }
      }
    }

    // Call the OpenClaw API
    const response = await client.createCalendarEvent(args);

    if (response.success) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                success: true,
                eventId: response.eventId,
                title: args.title,
                startTime: args.startTime,
                message: 'Calendar event created successfully',
              },
              null,
              2
            ),
          },
        ],
      };
    } else {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                success: false,
                title: args.title,
                error: response.error || 'Failed to create calendar event',
              },
              null,
              2
            ),
          },
        ],
        isError: true,
      };
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              error: 'Unexpected error occurred',
              details: error instanceof Error ? error.message : String(error),
            },
            null,
            2
          ),
        },
      ],
      isError: true,
    };
  }
}

/**
 * Tool definition for create_calendar_event
 */
export const CreateCalendarEventTool = {
  name: 'create_calendar_event',
  description: 'Create a calendar event with title, description, time, location, and attendees',
  inputSchema: CreateCalendarEventInputSchema,
};
