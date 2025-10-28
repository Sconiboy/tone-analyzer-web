import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { invokeLLM } from "./_core/llm";
import { createAnalysis, getUserAnalyses, getAnalysisById } from "./db";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  analysis: router({
    analyze: protectedProcedure
      .input(z.object({
        messageText: z.string().min(1),
        messageType: z.enum(["sms", "email"]),
        relationship: z.enum(["friend", "coworker", "other"]),
        additionalContext: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const systemPrompt = `You are a tone and sentiment analysis expert. Analyze the provided message and return a JSON response with the following structure:
{
  "sentiment": "positive" | "neutral" | "negative" | "confrontational",
  "colorCode": "green" | "yellow" | "red",
  "toneAnalysis": "Detailed explanation of the tone",
  "impliedMeanings": ["array", "of", "implied", "meanings"],
  "suggestedResponses": {
    "professional": "A professional response",
    "friendly": "A friendly response",
    "casual": "A casual response",
    "diplomatic": "A diplomatic response"
  }
}

Color codes:
- green: positive, friendly, no concerns
- yellow: neutral, needs more context, or ambiguous
- red: negative, confrontational, or potentially problematic

Consider the message type (${input.messageType}) and relationship (${input.relationship}) in your analysis.`;

        const userPrompt = `Message: "${input.messageText}"${input.additionalContext ? `\n\nAdditional context: ${input.additionalContext}` : ''}`;

        const response = await invokeLLM({
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "tone_analysis",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  sentiment: {
                    type: "string",
                    enum: ["positive", "neutral", "negative", "confrontational"]
                  },
                  colorCode: {
                    type: "string",
                    enum: ["green", "yellow", "red"]
                  },
                  toneAnalysis: { type: "string" },
                  impliedMeanings: {
                    type: "array",
                    items: { type: "string" }
                  },
                  suggestedResponses: {
                    type: "object",
                    properties: {
                      professional: { type: "string" },
                      friendly: { type: "string" },
                      casual: { type: "string" },
                      diplomatic: { type: "string" }
                    },
                    required: ["professional", "friendly", "casual", "diplomatic"],
                    additionalProperties: false
                  }
                },
                required: ["sentiment", "colorCode", "toneAnalysis", "impliedMeanings", "suggestedResponses"],
                additionalProperties: false
              }
            }
          }
        });

        const content = response.choices[0].message.content;
        const analysisResult = JSON.parse(typeof content === 'string' ? content : '');

        // Save to database
        await createAnalysis({
          userId: ctx.user.id,
          messageText: input.messageText,
          messageType: input.messageType,
          relationship: input.relationship,
          additionalContext: input.additionalContext || null,
          toneResult: JSON.stringify({
            toneAnalysis: analysisResult.toneAnalysis,
            impliedMeanings: analysisResult.impliedMeanings
          }),
          sentiment: analysisResult.sentiment,
          colorCode: analysisResult.colorCode,
          suggestedResponses: JSON.stringify(analysisResult.suggestedResponses)
        });

        return analysisResult;
      }),

    history: protectedProcedure.query(async ({ ctx }) => {
      const results = await getUserAnalyses(ctx.user.id);
      return results.map(r => ({
        ...r,
        toneResult: JSON.parse(r.toneResult),
        suggestedResponses: r.suggestedResponses ? JSON.parse(r.suggestedResponses) : null
      }));
    }),

    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const result = await getAnalysisById(input.id);
        if (!result) return null;
        return {
          ...result,
          toneResult: JSON.parse(result.toneResult),
          suggestedResponses: result.suggestedResponses ? JSON.parse(result.suggestedResponses) : null
        };
      }),
  }),
});

export type AppRouter = typeof appRouter;
