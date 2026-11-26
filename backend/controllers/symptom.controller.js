import SymptomAssessment from "../models/SymptomAssessment.js";
import {
  analyseSymptomsWithAI,
  generateFollowUpQuestions,
  refineAssessmentWithAI,
} from "../services/aiService.js";
import { ApiError, ApiResponse, asyncHandler } from "../utils/ApiResponse.js";

const ruleSetVersion = () => process.env.SYMPTOM_RULE_SET_VERSION || "1.0.0";

/** Save the assessment when the user is signed in and consented. */
async function maybeSave(req, { symptoms, language, result, consentToSave }) {
  if (!consentToSave || !req.user) return null;
  const assessment = await SymptomAssessment.create({
    patient: req.user._id,
    symptoms,
    language,
    inputLanguage: language,
    responseLanguage: language,
    result,
    guidance: result.guidance || "",
    urgency: result.urgency,
    ruleSetVersion: ruleSetVersion(),
    consented: true,
    consentToSave: true,
    isGuest: false,
  });
  return assessment._id;
}

/** Final response — no more questions. */
function sendComplete(res, result, savedId) {
  res.status(200).json(
    new ApiResponse(
      200,
      { ...result, ruleSetVersion: ruleSetVersion(), status: "complete", questions: [], savedId, saved: !!savedId },
      "Symptom assessment complete."
    )
  );
}

/**
 * POST /api/symptoms/analyze
 * Analyze symptoms. Public endpoint (guests allowed).
 *
 * Two-step flow:
 *   - First call (no `answers`) returns `status: "needs_more_info"` with a few
 *     clarifying `questions` — unless it is an emergency, which goes straight
 *     to completion.
 *   - Second call (with `answers`) returns the refined final assessment
 *     (`status: "complete"`).
 *
 * If the user is authenticated and consents, the final assessment is saved.
 */
export const analyzeSymptoms = asyncHandler(async (req, res) => {
  const { symptoms, language = "en", answers = [], consentToSave = false } = req.body;
  const hasAnswers = Array.isArray(answers) && answers.length > 0;

  // Step 2 — refine with the follow-up answers.
  if (hasAnswers) {
    const result = await refineAssessmentWithAI(symptoms, answers, language);
    const savedId = await maybeSave(req, { symptoms, language, result, consentToSave });
    return sendComplete(res, result, savedId);
  }

  // Step 1 — initial assessment.
  const result = await analyseSymptomsWithAI(symptoms, language);

  // Emergencies skip the questions and go straight to the final guidance.
  if (result.isEmergency) {
    const savedId = await maybeSave(req, { symptoms, language, result, consentToSave });
    return sendComplete(res, result, savedId);
  }

  const { questions, mode: questionsMode } = await generateFollowUpQuestions(symptoms, language);

  // Nothing worth asking — return the assessment directly.
  if (questions.length === 0) {
    const savedId = await maybeSave(req, { symptoms, language, result, consentToSave });
    return sendComplete(res, result, savedId);
  }

  res.status(200).json(
    new ApiResponse(
      200,
      { ...result, ruleSetVersion: ruleSetVersion(), status: "needs_more_info", questions, questionsMode },
      "A few follow-up questions are needed for a more accurate answer."
    )
  );
});

/**
 * GET /api/symptoms/history
 * Authenticated patient's saved symptom history.
 */
export const getSymptomHistory = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page || "1", 10);
  const limit = parseInt(req.query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    SymptomAssessment.find({ patient: req.user._id, consented: true })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    SymptomAssessment.countDocuments({ patient: req.user._id, consented: true }),
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      items,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    }, "Symptom history retrieved.")
  );
});

/**
 * DELETE /api/symptoms/history/:id
 * Patient deletes one of their saved assessments.
 */
export const deleteSymptomHistory = asyncHandler(async (req, res) => {
  const assessment = await SymptomAssessment.findOneAndDelete({
    _id: req.params.id,
    patient: req.user._id,
  });

  if (!assessment) {
    throw new ApiError(404, "Assessment not found or you are not authorized.");
  }

  res.status(200).json(new ApiResponse(200, null, "Symptom assessment deleted."));
});
