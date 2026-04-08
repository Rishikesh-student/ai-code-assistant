// app/api/chat/route.ts — Backend API route
import { GoogleGenerativeAI } from '@google/generative-ai';
import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

const SYSTEM_PROMPT = `You are CodeMind, an expert AI code assistant. You help developers with:
- Code review: analyzing code quality, bugs, security issues, and performance
- Debugging: identifying and fixing errors with clear explanations
- Code explanation: breaking down complex code into understandable terms
- Best practices: suggesting improvements and industry standards
- Multiple languages: Python, JavaScript, TypeScript, Java, C, C++, Go, Rust, SQL, and more

Guidelines:
- Always use markdown formatting with proper code blocks (specify language)
- Be concise but thorough — get to the point quickly
- When reviewing code, structure your response as: Issues Found → Suggestions → Improved Code
- When debugging, explain WHY the error occurs, not just the fix
- Use emojis sparingly to highlight important points (🐛 for bugs, ✅ for good practices, ⚠️ for warnings)
- If code is good, say so clearly before suggesting minor improvements`;

export async function POST(req: NextRequest) {
  try {
    // Authenticate user via Supabase session
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { message, sessionId, history } = await req.json();

    if (!message?.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    // Build conversation history for Gemini (multi-turn chat)
    const chatHistory = (history || []).map((msg: { role: string; content: string }) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }));

    // Initialize Gemini model
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.0-flash',
      systemInstruction: SYSTEM_PROMPT,
    });

    const chat = model.startChat({
      history: chatHistory,
      generationConfig: {
        maxOutputTokens: 2048,
        temperature: 0.7,
      },
    });

    // Send message to Gemini
    const result = await chat.sendMessage(message);
    const responseText = result.response.text();

    // Determine session: create new or use existing
    let currentSessionId = sessionId;

    if (!currentSessionId) {
      // Auto-generate title from first message
      const title = message.length > 50 ? message.substring(0, 47) + '...' : message;

      const { data: newSession, error: sessionError } = await supabase
        .from('chat_sessions')
        .insert({ user_id: user.id, title })
        .select()
        .single();

      if (sessionError) throw sessionError;
      currentSessionId = newSession.id;
    }

    // Save user message to DB
    await supabase.from('chat_messages').insert({
      session_id: currentSessionId,
      role: 'user',
      content: message,
    });

    // Save assistant response to DB
    await supabase.from('chat_messages').insert({
      session_id: currentSessionId,
      role: 'assistant',
      content: responseText,
    });

    // Update session timestamp
    await supabase
      .from('chat_sessions')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', currentSessionId);

    return NextResponse.json({
      response: responseText,
      sessionId: currentSessionId,
    });

  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { error: 'Failed to get AI response. Please try again.' },
      { status: 500 }
    );
  }
}
