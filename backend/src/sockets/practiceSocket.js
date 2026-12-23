import { PracticeSession } from '../models/PracticeSession.js';
import { Resource } from '../models/Resource.js';
import { generateFollowUpReply } from '../ai/conversationEngine.js';
import { authenticateSocket } from '../middleware/auth.js';

export function setupPracticeSockets(io) {
  io.use(authenticateSocket);

  io.on('connection', (socket) => {
    socket.on('session:join', async ({ sessionId }) => {
      try {
        const session = await PracticeSession.findOne({
          _id: sessionId,
          userId: socket.user._id,
        }).select('_id');

        if (!session) {
          socket.emit('session:error', { message: 'Session not found or access denied.' });
          return;
        }
        socket.join(`session:${sessionId}`);
        socket.emit('session:joined', { sessionId });
      } catch {
        socket.emit('session:error', { message: 'Failed to join session.' });
      }
    });

    socket.on('session:message', async ({ sessionId, content, inputType = 'text', voiceMetrics, slideNumber }) => {
      try {
        if (!content || !String(content).trim()) return;

        const session = await PracticeSession.findOne({
          _id: sessionId,
          userId: socket.user._id,
        });

        if (!session || session.status !== 'active') {
          socket.emit('session:error', { message: 'Active session not found.' });
          return;
        }

        const resources = session.resourceIds?.length
          ? await Resource.find({ _id: { $in: session.resourceIds }, userId: socket.user._id })
          : [];

        if (typeof slideNumber === 'number' && session.mode === 'presentation') {
          session.config.currentSlide = Math.max(1, Math.min(session.config.totalSlides || 1, slideNumber));
        }

        const userMsg = {
          sender: 'user',
          speakerName: socket.user.name,
          content: String(content).trim(),
          inputType,
          ...(voiceMetrics ? { voiceMetrics } : {}),
          slideNumber: session.mode === 'presentation' ? session.config.currentSlide : undefined,
          timestamp: new Date(),
        };
        session.messages.push(userMsg);

        io.to(`session:${sessionId}`).emit('session:ai_typing', { isTyping: true });

        const aiText = await generateFollowUpReply(session, String(content).trim(), resources);
        const aiMsg = {
          sender: 'ai',
          speakerName: session.mode === 'group_discussion' ? 'GD Panel' : 'PrepMate AI',
          content: aiText,
          inputType: 'text',
          slideNumber: session.mode === 'presentation' ? session.config.currentSlide : undefined,
          timestamp: new Date(),
        };
        session.messages.push(aiMsg);
        await session.save();

        io.to(`session:${sessionId}`).emit('session:ai_typing', { isTyping: false });
        io.to(`session:${sessionId}`).emit('session:new_messages', {
          userMessage: session.messages[session.messages.length - 2],
          aiMessage: session.messages[session.messages.length - 1],
          config: session.config,
        });
      } catch {
        io.to(`session:${sessionId}`).emit('session:ai_typing', { isTyping: false });
        socket.emit('session:error', { message: 'Failed to process message.' });
      }
    });
  });
}
