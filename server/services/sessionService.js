import Session from '../models/Session.js';
import User from '../models/User.js';

export const getSessionsForUser = async (userId, role) => {
    const mongoose = (await import('mongoose')).default;
    const Expert = (await import('../models/expertModel.js')).default;

    let query = {};

    if (role === 'expert') {
        // Find the expert profile associated with this user
        const expertDoc = await Expert.findOne({ userId: userId });
        const possibleIds = [userId];
        if (expertDoc) {
            possibleIds.push(expertDoc._id);
        }
        query = { expertId: { $in: possibleIds } };
    } else {
        query = { candidateId: userId };
    }

    // 1. Fetch raw sessions
    const sessions = await Session.find({
        ...query,
        status: { $in: ['pending', 'upcoming', 'Upcoming', 'confirmed', 'live', 'completed', 'cancelled', 'no-show', 'CANDIDATE_NO_SHOW'] }
    }).sort({ startTime: -1 }).lean();

    // 2. Enrich
    const enrichedSessions = await Promise.all(sessions.map(async (session) => {
        try {
            // Auto-confirm any pending paid session if a verified payment record exists
            if (session.status === 'pending' && Number(session.price) > 0) {
                try {
                    const PaymentRecord = (await import('../models/PaymentRecord.js')).default;
                    const payRecord = await PaymentRecord.findOne({ sessionId: session.sessionId, status: 'verified' });
                    if (payRecord) {
                        session.status = 'confirmed';
                        Session.updateOne({ sessionId: session.sessionId }, { $set: { status: 'confirmed' } }).catch(() => {});
                    }
                } catch (_) {}
            }
            let expert = null;
            let candidate = null;
            const lookupId = session.expertId;

            // Fetch Expert Info
            if (mongoose.Types.ObjectId.isValid(lookupId)) {
                const oid = new mongoose.Types.ObjectId(lookupId);
                expert = await Expert.findOne({ userId: oid }).populate('userId');
                if (!expert) expert = await Expert.findById(oid).populate('userId');
                if (!expert) expert = await Expert.findOne({ userId: lookupId.toString() }).populate('userId');
            } else if (typeof lookupId === 'string' && lookupId.includes('@')) {
                const userByEmail = await User.findOne({ email: lookupId.toLowerCase() });
                if (userByEmail) {
                    expert = await Expert.findOne({ userId: userByEmail._id }).populate('userId');
                }
            }

            // Fetch Candidate Info
            if (mongoose.Types.ObjectId.isValid(session.candidateId)) {
                candidate = await User.findById(session.candidateId);
            } else if (typeof session.candidateId === 'string' && session.candidateId.includes('@')) {
                candidate = await User.findOne({ email: session.candidateId.toLowerCase() });
            }

            // Resilient Names
            let expertName = 'Unknown Expert';
            if (expert) {
                expertName = expert.personalInformation?.userName || expert.userId?.name || 'Expert';
            } else {
                // User fallback
                const u = await User.findById(lookupId).catch(() => null);
                if (u) {
                    expertName = u.name;
                } else if (typeof lookupId === 'string' && !mongoose.Types.ObjectId.isValid(lookupId)) {
                    expertName = lookupId;
                } else {
                    expertName = lookupId || 'Unknown Expert'; // Fallback to ID
                }
            }

            const isObjectId = (str) => /^[0-9a-fA-F]{24}$/.test(String(str));
            if (expertName === 'Unknown Expert' || isObjectId(expertName)) {
                expertName = 'Expert';
            }

            const candidateName = candidate?.name || (typeof session.candidateId === 'string' ? session.candidateId : 'Candidate');

            let expertReview = null;
            let candidateReview = null;
            try {
                const ReviewDetails = (await import('../models/reviewModel.js')).default;
                const [review, candRev] = await Promise.all([
                    ReviewDetails.findOne({ sessionId: session.sessionId, reviewerRole: 'expert' }),
                    ReviewDetails.findOne({ sessionId: session.sessionId, reviewerRole: 'candidate' })
                ]);
                if (review) {
                    expertReview = {
                        overallRating: (
                            review.technicalRating != null &&
                            review.communicationRating != null &&
                            review.problemSolvingRating != null &&
                            review.designRating != null &&
                            review.behavioralRating != null
                        ) ? Number(((
                            Number(review.technicalRating) +
                            Number(review.communicationRating) +
                            Number(review.problemSolvingRating) +
                            Number(review.designRating) +
                            Number(review.behavioralRating)
                        ) / 5).toFixed(1)) : review.overallRating,
                        technicalRating: review.technicalRating,
                        communicationRating: review.communicationRating,
                        problemSolvingRating: review.problemSolvingRating,
                        designRating: review.designRating,
                        behavioralRating: review.behavioralRating,
                        hiringDecision: review.hiringDecision || 'Hire',
                        recommendation: review.recommendation || '',
                        feedback: review.feedback,
                        suggestions: review.suggestions,
                        strengths: review.strengths,
                        weaknesses: review.weaknesses,
                        createdAt: review.createdAt
                    };
                }
                if (candRev) {
                    candidateReview = {
                        overallRating: candRev.overallRating,
                        feedback: candRev.feedback,
                        createdAt: candRev.createdAt
                    };
                }
            } catch (revErr) {
                console.error(`[sessionService] Review enrichment error for ${session.sessionId}:`, revErr);
            }

            let candidateResume = null;
            if (candidate?._id) {
                try {
                    const Resume = (await import('../models/Resume.js')).default;
                    candidateResume = await Resume.findOne({ userId: candidate._id, isDefault: true }).lean();
                    if (!candidateResume) {
                        candidateResume = await Resume.findOne({ userId: candidate._id }).sort({ updatedAt: -1 }).lean();
                    }
                } catch (resErr) {
                    console.error("Resume lookup failed:", resErr);
                }
            }

            const candidatePhone = candidate?.personalInfo?.phone || "";
            const candidateLocation = [candidate?.personalInfo?.city, candidate?.personalInfo?.state, candidate?.personalInfo?.country].filter(Boolean).join(', ');
            const candidateSkills = [
                ...(candidate?.skills?.technical || []),
                ...(candidate?.skills?.soft || [])
            ];
            const candidateEducation = candidate?.education || [];
            const candidateExperience = candidate?.experience || [];
            const candidateResumeUrl = `/api/sessions/${session.sessionId}/resume`;
            const candidateRawResumeUrl = candidateResume?.fileUrl || null;
            const candidateResumeName = candidateResume?.fileName || (candidateName ? `${candidateName.replace(/\s+/g, '_')}_Resume.pdf` : 'Resume.pdf');

            return {
                ...session,
                expertName,
                candidateName,
                expertReview,
                candidateReview,
                expertDetails: {
                    name: expertName,
                    role: expert?.professionalDetails?.title || 'Expert',
                    company: expert?.professionalDetails?.company || 'N/A',
                    profileImage: expert?.profileImage || expert?.userId?.profileImage || null
                },
                candidateDetails: candidate ? {
                    name: candidateName,
                    email: candidate.email,
                    phone: candidatePhone,
                    location: candidateLocation,
                    profileImage: candidate.profileImage,
                    skills: candidateSkills,
                    education: candidateEducation,
                    experience: candidateExperience,
                    resumeUrl: candidateResumeUrl,
                    rawResumeUrl: candidateRawResumeUrl,
                    resumeName: candidateResumeName,
                    resumeData: candidateResume || null
                } : null
            };
        } catch (err) {
            console.error(`Error enriching session ${session.sessionId}:`, err);
            return session;
        }
    }));

    return enrichedSessions;
};

export const createRestrictedTestSession = async (expertEmail, candidateEmail, customStartTime, customEndTime) => {
    const expert = await User.findOne({ email: expertEmail });
    if (!expert) throw new Error(`Expert not found: ${expertEmail}`);

    const candidate = await User.findOne({ email: candidateEmail });
    if (!candidate) throw new Error(`Candidate not found: ${candidateEmail}`);

    let nextStart;
    const now = new Date();

    if (customStartTime) {
        if (customStartTime === 'NOW') {
            nextStart = new Date(now.getTime() + 2 * 60 * 1000); // 2 mins
        } else {
            nextStart = new Date(customStartTime);
        }
    } else {
        nextStart = new Date(now);
        nextStart.setUTCHours(10, 0, 0, 0);
        if (nextStart <= now) nextStart.setDate(nextStart.getDate() + 1);
    }

    let endTime;
    if (customEndTime) {
        endTime = new Date(customEndTime);
    } else {
        endTime = new Date(nextStart.getTime() + 60 * 60 * 1000);
    }

    const sessionId = `test-restricted-${expert._id}-${candidate._id}`;
    let session = await Session.findOne({ sessionId });

    if (!session) {
        session = new Session({
            sessionId,
            expertId: expert._id.toString(),
            candidateId: candidate._id.toString(),
            startTime: nextStart,
            endTime: endTime,
            topics: ["Restricted Test", "Strict Auth"],
            status: "confirmed"
        });
        await session.save();
    } else {
        session.startTime = nextStart;
        session.endTime = endTime;
        session.status = "confirmed";
        await session.save();
    }

    return {
        session,
        expertId: expert._id,
        candidateId: candidate._id
    };
};

export const getSessionById = async (sessionId) => {
    return await Session.findOne({ sessionId });
};

export const updateSessionMeetingLink = async (sessionId, meetingLink, isCustom = true) => {
    return await Session.findOneAndUpdate(
        { sessionId },
        { $set: { meetingLink: meetingLink || null, isCustomMeetingLink: isCustom } },
        { new: true }
    );
};

export const completeSession = async (sessionId) => {
    return await Session.findOneAndUpdate(
        {
            sessionId,
            status: { $nin: ['cancelled', 'no-show', 'CANDIDATE_NO_SHOW'] }
        },
        { $set: { status: 'completed' } },
        { new: true }
    );
};

export const markSessionNoShow = async (sessionId, { reportedBy, reason } = {}) => {
    return await Session.findOneAndUpdate(
        {
            sessionId,
            status: { $nin: ['completed', 'evaluated', 'cancelled', 'no-show', 'CANDIDATE_NO_SHOW'] }
        },
        {
            $set: {
                status: 'CANDIDATE_NO_SHOW',
                noShowReportedBy: reportedBy,
                noShowReportedAt: new Date(),
                noShowReason: reason || 'Candidate did not attend within grace period'
            }
        },
        { new: true }
    );
};

export const createSession = async (sessionData, options = {}) => {
    // Dynamically resolve and guarantee categoryId and categoryNameSnapshot
    try {
        const Category = (await import('../models/Category.js')).default;
        const ExpertDetails = (await import('../models/expertModel.js')).default;

        if (!sessionData.categoryId || !sessionData.categoryNameSnapshot) {
            let catName = null;
            if (sessionData.expertId) {
                const expertDoc = await ExpertDetails.findOne({
                    $or: [{ _id: sessionData.expertId }, { userId: sessionData.expertId }]
                }).lean();
                catName = expertDoc?.personalInformation?.category || expertDoc?.category;
            }

            if (!catName && sessionData.categoryId) {
                const catDoc = await Category.findById(sessionData.categoryId).lean();
                if (catDoc) {
                    sessionData.categoryNameSnapshot = catDoc.name;
                }
            } else if (catName) {
                const catDoc = await Category.findOne({ name: { $regex: new RegExp(`^${catName.trim()}$`, 'i') } }).lean();
                if (catDoc) {
                    sessionData.categoryId = catDoc._id;
                    sessionData.categoryNameSnapshot = catDoc.name;
                } else {
                    sessionData.categoryNameSnapshot = catName;
                }
            }
        } else if (sessionData.categoryId && !sessionData.categoryNameSnapshot) {
            const catDoc = await Category.findById(sessionData.categoryId).lean();
            if (catDoc) {
                sessionData.categoryNameSnapshot = catDoc.name;
            }
        }
    } catch (err) {
        console.error("[createSession] Category resolution warning:", err?.message || err);
    }

    // Atomic Concurrency Protection: Auto-populate slotLockKey if not provided
    if (!sessionData.slotLockKey && sessionData.expertId && sessionData.startTime && sessionData.endTime) {
        const eId = sessionData.expertId?._id || sessionData.expertId?.id || sessionData.expertId;
        const startMs = new Date(sessionData.startTime).getTime();
        const endMs = new Date(sessionData.endTime).getTime();
        sessionData.slotLockKey = `${eId}_${startMs}_${endMs}`;
    }

    const session = new Session(sessionData);
    return await session.save(options);
};

export const getSessionsByExpertId = async (expertId) => {
    if (!expertId) return [];
    let expertIds = [expertId, expertId.toString()];
    try {
        const ExpertDetails = (await import('../models/expertModel.js')).default;
        const User = (await import('../models/User.js')).default;
        const mongoose = (await import('mongoose')).default;

        let expert = null;
        if (mongoose.Types.ObjectId.isValid(expertId)) {
            const oid = new mongoose.Types.ObjectId(expertId);
            expert = await ExpertDetails.findOne({ $or: [{ _id: oid }, { userId: oid }] }).lean();
        } else {
            expert = await ExpertDetails.findOne({
                $or: [
                    { expertID: expertId },
                    { "personalInformation.expertID": expertId },
                    { "personalInformation.userName": expertId }
                ]
            }).lean();
            if (!expert) {
                const user = await User.findOne({
                    $or: [
                        { email: String(expertId).toLowerCase() },
                        { name: expertId }
                    ]
                }).lean();
                if (user) {
                    expert = await ExpertDetails.findOne({ userId: user._id }).lean();
                    expertIds.push(user._id, user._id.toString());
                }
            }
        }

        if (expert) {
            if (expert._id) {
                expertIds.push(expert._id, expert._id.toString());
            }
            if (expert.userId) {
                expertIds.push(expert.userId, expert.userId.toString());
            }
        }
    } catch (err) {
        console.error("Error resolving expert in getSessionsByExpertId:", err);
    }

    const mongoose = (await import('mongoose')).default;
    const queryIds = [];
    for (const id of expertIds) {
        if (id) {
            queryIds.push(id);
            if (mongoose.Types.ObjectId.isValid(id) && typeof id === 'string') {
                try {
                    queryIds.push(new mongoose.Types.ObjectId(id));
                } catch (_) { }
            }
        }
    }

    return await Session.find({
        $or: [
            { expertId: { $in: queryIds } },
            { "expert.id": { $in: queryIds } }
        ],
        status: { $nin: ['cancelled', 'Cancelled', 'CANCELLED', 'rejected', 'Rejected', 'REJECTED', 'declined', 'Declined', 'DECLINED', 'failed', 'Failed', 'FAILED', 'expired', 'Expired', 'EXPIRED'] }
    }).lean();
};

export const getSessionsByCandidateId = async (candidateId) => {
    return await Session.find({
        candidateId,
        status: { $nin: ['cancelled', 'Cancelled', 'CANCELLED', 'rejected', 'Rejected', 'REJECTED', 'declined', 'Declined', 'DECLINED', 'failed', 'Failed', 'FAILED', 'expired', 'Expired', 'EXPIRED'] }
    });
};

export const seedTestSession = async () => {
    // Legacy seeding disabled in favor of dummySeed.js
    console.log("Skipping legacy seedTestSession");
    return [];
};

export const getAllSessions = async () => {
    const Expert = (await import('../models/expertModel.js')).default;
    const User = (await import('../models/User.js')).default;
    const mongoose = (await import('mongoose')).default;

    const sessions = await Session.find().sort({ startTime: -1 }).lean();
    if (!sessions.length) return [];

    // Batch-collect all lookup IDs and emails so we resolve 650+ sessions in 2 queries instead of 4,000+
    const idStrings = new Set();
    const objectIds = [];
    const emails = new Set();

    const collectLookup = (val) => {
        if (!val) return;
        const s = String(val).trim();
        if (!s) return;
        idStrings.add(s);
        if (mongoose.Types.ObjectId.isValid(s)) {
            objectIds.push(new mongoose.Types.ObjectId(s));
        } else if (s.includes('@')) {
            emails.add(s.toLowerCase());
        }
    };

    for (const s of sessions) {
        collectLookup(s.expertId);
        collectLookup(s.candidateId);
    }

    const userOrClauses = [];
    if (objectIds.length) userOrClauses.push({ _id: { $in: objectIds } });
    if (emails.size) userOrClauses.push({ email: { $in: Array.from(emails) } });

    const expertOrClauses = [];
    if (objectIds.length) {
        expertOrClauses.push({ userId: { $in: objectIds } });
        expertOrClauses.push({ _id: { $in: objectIds } });
    }
    if (idStrings.size) {
        expertOrClauses.push({ userId: { $in: Array.from(idStrings) } });
    }

    const [users, experts] = await Promise.all([
        userOrClauses.length ? User.find({ $or: userOrClauses }).lean() : Promise.resolve([]),
        expertOrClauses.length ? Expert.find({ $or: expertOrClauses }).lean() : Promise.resolve([]),
    ]);

    const userById = new Map();
    const userByEmail = new Map();
    for (const u of users) {
        if (u._id) userById.set(String(u._id), u);
        if (u.email) userByEmail.set(u.email.toLowerCase(), u);
    }

    // Fetch any missing users referenced by expert.userId that weren't in session.expertId directly
    const missingUserIds = [];
    for (const exp of experts) {
        if (exp.userId && mongoose.Types.ObjectId.isValid(exp.userId)) {
            const uid = String(exp.userId);
            if (!userById.has(uid)) {
                missingUserIds.push(new mongoose.Types.ObjectId(uid));
            }
        }
    }
    if (missingUserIds.length) {
        const extraUsers = await User.find({ _id: { $in: missingUserIds } }).lean();
        for (const u of extraUsers) {
            if (u._id) userById.set(String(u._id), u);
            if (u.email) userByEmail.set(u.email.toLowerCase(), u);
        }
    }

    // Also find experts linked by email->userId when session.expertId stored an email
    if (emails.size) {
        const emailUserIds = Array.from(emails)
            .map((e) => userByEmail.get(e)?._id)
            .filter(Boolean);
        if (emailUserIds.length) {
            const extraExperts = await Expert.find({ userId: { $in: emailUserIds } }).lean();
            for (const exp of extraExperts) {
                experts.push(exp);
            }
        }
    }

    const expertById = new Map();
    const expertByUserId = new Map();
    for (const exp of experts) {
        if (exp._id) expertById.set(String(exp._id), exp);
        if (exp.userId) expertByUserId.set(String(exp.userId), exp);
    }

    const isObjectIdStr = (str) => /^[0-9a-fA-F]{24}$/.test(String(str));

    return sessions.map((session) => {
        const lookupId = session.expertId;
        const lookupStr = lookupId ? String(lookupId).trim() : '';

        let expert = null;
        let expertUser = null;

        if (lookupStr) {
            if (mongoose.Types.ObjectId.isValid(lookupStr)) {
                expert = expertByUserId.get(lookupStr) || expertById.get(lookupStr) || null;
                if (!expert) {
                    expertUser = userById.get(lookupStr) || null;
                    if (expertUser?._id) {
                        expert = expertByUserId.get(String(expertUser._id)) || null;
                    }
                }
            } else if (lookupStr.includes('@')) {
                expertUser = userByEmail.get(lookupStr.toLowerCase()) || null;
                if (expertUser?._id) {
                    expert = expertByUserId.get(String(expertUser._id)) || null;
                }
            }
        }

        if (expert?.userId && !expertUser) {
            expertUser = userById.get(String(expert.userId)) || null;
        }

        const candStr = session.candidateId ? String(session.candidateId).trim() : '';
        let candidate = null;
        if (candStr) {
            if (mongoose.Types.ObjectId.isValid(candStr)) {
                candidate = userById.get(candStr) || null;
            } else if (candStr.includes('@')) {
                candidate = userByEmail.get(candStr.toLowerCase()) || null;
            }
        }

        let expertName = 'Unknown Expert';
        if (expert) {
            expertName = expert.personalInformation?.userName || expertUser?.name || 'Expert';
        } else if (expertUser) {
            expertName = expertUser.name || 'Expert';
        } else if (typeof lookupId === 'string' && !mongoose.Types.ObjectId.isValid(lookupId)) {
            expertName = lookupId;
        } else {
            expertName = lookupId || 'Unknown Expert';
        }

        if (expertName === 'Unknown Expert' || isObjectIdStr(expertName)) {
            expertName = expertUser?.name || 'Expert';
        }

        const candidateName = candidate?.name || (typeof session.candidateId === 'string' ? session.candidateId : 'Candidate');

        const expertDetails = {
            id: expert?._id ? expert._id.toString() : null,
            userId: expertUser?._id ? expertUser._id.toString() : (session.expertId ? session.expertId.toString() : null),
            name: expertName,
            email: expertUser?.email || (typeof lookupId === 'string' && lookupId.includes('@') ? lookupId : null),
            phone: expertUser?.personalInfo?.phone || expertUser?.phone || null,
            profileImage: expert?.profileImage || expertUser?.profileImage || null,
            title: expert?.professionalDetails?.title || expertUser?.experience?.[0]?.position || 'Domain Expert',
            company: expert?.professionalDetails?.company || expertUser?.experience?.[0]?.company || 'Mockeefy Mentor',
            category: expert?.personalInformation?.category || null,
            level: expert?.professionalDetails?.level || session.level || 'Rising Mentor',
            totalExperience: expert?.professionalDetails?.totalExperience ?? null,
            domains: expert?.skillsAndExpertise?.domains || [],
            tools: expert?.skillsAndExpertise?.tools || [],
            languages: expert?.skillsAndExpertise?.languages || [],
            linkedin: expert?.verification?.linkedin || null,
            status: expert?.status || expertUser?.status || 'Active',
            avgRating: expert?.metrics?.avgRating || null,
            totalSessions: expert?.metrics?.totalSessions || 0,
            city: expertUser?.personalInfo?.city || null,
            state: expertUser?.personalInfo?.state || null,
            country: expertUser?.personalInfo?.country || null,
            bio: expertUser?.personalInfo?.bio || null,
        };

        const candidateDetails = candidate ? {
            id: candidate._id ? candidate._id.toString() : (session.candidateId ? session.candidateId.toString() : null),
            name: candidate.name || candidateName,
            email: candidate.email || (typeof session.candidateId === 'string' && session.candidateId.includes('@') ? session.candidateId : null),
            phone: candidate.personalInfo?.phone || candidate.phone || null,
            profileImage: candidate.profileImage || null,
            city: candidate.personalInfo?.city || null,
            state: candidate.personalInfo?.state || null,
            country: candidate.personalInfo?.country || null,
            gender: candidate.personalInfo?.gender || null,
            title: candidate.experience?.[0]?.position || null,
            company: candidate.experience?.[0]?.company || null,
            education: candidate.education?.[0]
                ? `${candidate.education[0].degree || ''}${candidate.education[0].institution ? ' (' + candidate.education[0].institution + ')' : ''}`.trim()
                : null,
            experienceLevel: candidate.preferences?.experienceLevel || null,
            jobType: candidate.preferences?.jobType || null,
            technicalSkills: candidate.skills?.technical || [],
            userType: candidate.userType || 'candidate',
            status: candidate.status || 'Active',
            bio: candidate.personalInfo?.bio || null,
        } : {
            id: session.candidateId ? session.candidateId.toString() : null,
            name: candidateName,
            email: typeof session.candidateId === 'string' && session.candidateId.includes('@') ? session.candidateId : null,
            phone: null,
            profileImage: null,
            status: 'Active'
        };

        return {
            ...session,
            expertName,
            candidateName,
            expertDetails,
            candidateDetails,
            topic: session.topics?.[0] || "General Consultation",
            status: session.status,
            amount: session.price,
            date: session.startTime,
            duration: session.duration || "N/A"
        };
    });
};
