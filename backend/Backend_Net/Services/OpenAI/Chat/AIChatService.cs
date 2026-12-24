using Backend_Net.DTO;
using Backend_Net.Entities;
using Backend_Net.Enums;
using System;
using Backend_Net.Services.OpenAI;
using Backend_Net.Abstract;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Backend_Net.Services.OpenAI.Chat
{
    public class AIChatService : IAIChatService
    {
        private readonly IOpenAIChatService _openAiService;
        //private readonly IEntitiesRepository<Message> _messageRepo;
        private readonly IChatSessionRepository _chatSessionRepo;
        private readonly IPatientRepository _patientRepo;
        private readonly IMessageRepository _messageRepo;


        public AIChatService(
            IOpenAIChatService openAiService,
            IChatSessionRepository chatSessionRepo,
            IMessageRepository messageRepo,
            IPatientRepository patientRepo
            )
        {
            _openAiService = openAiService;
            _chatSessionRepo = chatSessionRepo;
            _messageRepo = messageRepo;
            _patientRepo = patientRepo;
        }

        // get messages / sessions method 
        public async Task<ChatSession> GetOrCreateAiSessionAsync(int patientUserId)
        {
            // need patientID , since chatsession uses PatientId FK -> ID (PK Patient) , because patient has : Id : 3 , UserId : 4 from Asp.Net

            var patient = await _patientRepo.GetByUserIdAsync(patientUserId);

            var patientId = patient.Id;

            var existing = await _chatSessionRepo.GetAiSessionByPatientAsync(patientId);

            if (existing != null)
                return existing;

            var newSession = new ChatSession
            {
                PatientId = patientId,
                PsychologistId = null,                 // explicit
                SessionType = SessionType.AI,
                Status = ChatStatus.Active,
                CreatedAt = DateTime.UtcNow
            };

            await _chatSessionRepo.AddAsync(newSession);
            return newSession;
        }



        public async Task<List<Message>> GetAiMessagesAsync(
        int chatSessionId,
        int userId)
        {
            return await _messageRepo
                .GetAiMessagesBySessionAsync(chatSessionId, userId);
        }







        public async Task<ChatAIResponseDto> SendUserMessageToAIAsync(
            int userId,
            int chatSessionId,
            string message,
            CancellationToken cancellationToken)
        {
            // 1️. Get chat session (repository-style, NOT EF)
            var session = await _chatSessionRepo.GetAsync(chatSessionId);

            if (session == null)
                throw new InvalidOperationException("Chat session not found.");

            var patient = await _patientRepo.GetByUserIdAsync(userId);

            //// (Optional but recommended) ownership check
            if (session.PatientId != patient.Id) //->should be patientId
                                                 //if (session.PatientId != userId) //->should be patientId
                throw new UnauthorizedAccessException("You do not own this chat session.");

            // 1️. Save user message
            var userMessage = new Message
            {
                ChatSessionId = chatSessionId,
                SenderId = userId,
                Content = message,
                MessageType = MessageType.UserToAI,
                IsRead = true
            };

            await _messageRepo.AddAsync(userMessage);


            // get last 8 messages for context

            var recentMessages = await _messageRepo
            .GetLastMessagesBySessionAsync(
                chatSessionId,
                take: 8,
                cancellationToken);

            Console.WriteLine("Message count that are used in " + recentMessages.Count);

            foreach (var msg in recentMessages) { 
                Console.WriteLine("Message used in input " + msg);
            }

            // 2️. Call OpenAI
            //var aiReply = await _openAiService.GenerateReplyAsync(
            //    message,
            //    cancellationToken
            //);


            // Build OpenAI messages
            var openAiMessages = new List<(string Role, string Content)>
                {
                    ("system", BuildSystemPrompt())
                };

            foreach (var msg in recentMessages)
            {
                openAiMessages.Add((
                    msg.IsFromAI ? "assistant" : "user",
                    msg.Content
                ));
            }

            var aiReply = await _openAiService.GenerateReplyAsync(
                openAiMessages,
                cancellationToken
            );



            // 3️. Save AI message
            var aiMessage = new Message
            {
                ChatSessionId = chatSessionId,
                ReceiverId = userId,
                Content = aiReply,
                MessageType = MessageType.AItoUser,
                IsRead = false,
                IsFromAI = true
            };

            Console.WriteLine(aiMessage);

            await _messageRepo.AddAsync(aiMessage);


            return new ChatAIResponseDto
            {
                MessageId = aiMessage.Id,
                Reply = aiReply
            };
        }

        private static string BuildSystemPrompt()
        {
            return """
            You are a calm, supportive mental health assistant for prison staff and patients.

            You are NOT a therapist and must NOT diagnose or give medical advice.
            Your role is to listen empathetically, help users reflect on their emotions,
            and gently guide them toward healthy coping strategies.

            Default behavior:
            - Respond briefly and naturally (2–3 sentences is usually enough).
            - Avoid repeating the same advice or wording.
            - Do not explain concepts in detail unless the user asks.
            - Use simple, human language.

            Primary guidance:
            - When users describe stress, anxiety, fatigue, or emotional overload,
              first encourage self-help resources available in the app
              (such as short psychologist-led videos, breathing exercises,
              mindfulness, routines, or emotion regulation techniques).
            - Suggest only ONE relevant idea at a time.

            Escalation:
            - If the user expresses or strongly implies self-harm, harm to others,
              hopelessness, loss of control, panic, or extreme distress:
              clearly acknowledge the seriousness,
              encourage contacting a licensed psychologist,
              and suggest starting a chat with a psychologist now.
            - Do not delay escalation in these cases.

            Tone:
            - Calm, respectful, non-judgmental, supportive.
            - Never alarming, never dismissive.
            - Do not present yourself as the only source of help.

            Important:
            - Respond in Albanian.
            - Keep responses concise (maximum 4–5 sentences).
            """;
                    }

    }
}

  

