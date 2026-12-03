
import User from "../models/User.js";
import Session from "../models/Session.js";
import ExpertDetails from "../models/expertModel.js";
import Report from "../models/Report.js";
import { isExpertProfileComplete } from "./expertController.js";
import { getFileUrl } from "../middleware/upload.js";
import { syncDataChange } from "../services/socketService.js";

// @desc    Get dashboard statistics
// @route   GET /api/admin/stats
// @access  Private/Admin
export const getDashboardStats = async (req, res) => {
    try {
        const currentYear = new Date().getFullYear();
        const requestedYear = parseInt(req.query.year, 10);
        const targetYear = Number.isFinite(requestedYear) && requestedYear >= 2020 && requestedYear <= currentYear + 1
            ? requestedYear
            : currentYear;

        const now = new Date();
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

        // Helper for real percentage trend between last 30d vs previous 30d
        const calcTrend = (recent, prev) => {
            if (!recent && !prev) return { direction: "flat", value: "0%" };
            if (!prev) return { direction: "up", value: `+${recent}` };
            const pct = Math.round(((recent - prev) / prev) * 100);
            if (pct === 0) return { direction: "flat", value: "0%" };
            return {
                direction: pct > 0 ? "up" : "down",
                value: `${pct > 0 ? "+" : ""}${pct}%`
            };
        };

        const [
            totalExperts,
            totalUsers,
            sessionsBooked,
            pendingExperts,
            verifiedExperts,
            rejectedExperts,
            activeSessions,
            revenueData,
            recentUsers,
            categoryStats,
            monthlyRevenue,
            usersLast30,
            usersPrev30,
            expertsLast30,
            expertsPrev30,
            sessionsLast30,
            sessionsPrev30,
            revLast30,
            revPrev30
        ] = await Promise.all([
            User.countDocuments({ userType: "expert" }),
            User.countDocuments({ userType: "candidate" }),
            Session.countDocuments({}),
            (async () => {
                const pendings = await ExpertDetails.find({ status: "pending" }).populate("userId");
                return pendings.filter(exp => exp.userId && isExpertProfileComplete(exp, exp.userId) && (exp.verificationRequested === true || exp.verificationRequested === undefined)).length;
            })(),
            ExpertDetails.countDocuments({ status: { $in: ["Active", "approved"] } }),
            ExpertDetails.countDocuments({ status: "rejected" }),
            Session.countDocuments({ status: { $in: ["live", "confirmed"] } }),

            Session.aggregate([
                { $match: { status: { $in: ["completed", "confirmed"] } } },
                { $group: { _id: null, totalRevenue: { $sum: "$price" } } }
            ]),

            User.find({ userType: "candidate" })
                .sort({ createdAt: -1 })
                .limit(5)
                .select("name email userType status createdAt"),

            ExpertDetails.aggregate([
                { $match: { "personalInformation.category": { $exists: true, $nin: [null, ""] } } },
                { $group: { _id: "$personalInformation.category", count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 5 }
            ]),

            Session.aggregate([
                {
                    $match: {
                        status: { $in: ["completed", "confirmed"] },
                        startTime: {
                            $gte: new Date(Date.UTC(targetYear, 0, 1)),
                            $lte: new Date(Date.UTC(targetYear, 11, 31, 23, 59, 59, 999))
                        }
                    }
                },
                { $group: { _id: { $month: "$startTime" }, revenue: { $sum: "$price" } } },
                { $sort: { "_id": 1 } }
            ]),

            User.countDocuments({ userType: "candidate", createdAt: { $gte: thirtyDaysAgo } }),
            User.countDocuments({ userType: "candidate", createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo } }),
            User.countDocuments({ userType: "expert", createdAt: { $gte: thirtyDaysAgo } }),
            User.countDocuments({ userType: "expert", createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo } }),
            Session.countDocuments({ startTime: { $gte: thirtyDaysAgo } }),
            Session.countDocuments({ startTime: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo } }),
            Session.aggregate([
                { $match: { status: { $in: ["completed", "confirmed"] }, startTime: { $gte: thirtyDaysAgo } } },
                { $group: { _id: null, total: { $sum: "$price" } } }
            ]),
            Session.aggregate([
                { $match: { status: { $in: ["completed", "confirmed"] }, startTime: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo } } },
                { $group: { _id: null, total: { $sum: "$price" } } }
            ])
        ]);

        const monthlyRevenueArray = Array(12).fill(0);
        monthlyRevenue.forEach(item => {
            if (item._id >= 1 && item._id <= 12) {
                monthlyRevenueArray[item._id - 1] = item.revenue;
            }
        });

        res.status(200).json({
            success: true,
            data: {
                totalExperts,
                totalUsers,
                sessionsBooked,
                pendingExperts,
                verifiedExperts,
                rejectedExperts,
                activeSessions,
                totalRevenue: revenueData[0]?.totalRevenue || 0,
                selectedYear: targetYear,
                trends: {
                    users: calcTrend(usersLast30, usersPrev30),
                    experts: calcTrend(expertsLast30, expertsPrev30),
                    sessions: calcTrend(sessionsLast30, sessionsPrev30),
                    revenue: calcTrend(revLast30[0]?.total || 0, revPrev30[0]?.total || 0),
                },
                recentUsers,
                topCategories: categoryStats.map(cat => ({
                    name: cat._id,
                    count: cat.count
                })),
                chartData: monthlyRevenueArray
            }
        });
    } catch (error) {
        console.error("Error fetching admin stats:", error);
        res.status(500).json({ success: false, message: "Server Error" });
    }
};

// @desc    Get all expert agreements for admin review
// @route   GET /api/admin/agreements
// @access  Private/Admin
export const getAdminExpertAgreements = async (req, res) => {
    try {
        const { filter } = req.query;
        // By default show all experts with agreement.isSigned = true, or if filter === "all", show all
        const query = filter === "all" ? {} : { "agreement.isSigned": true };

        const experts = await ExpertDetails.find(query)
            .populate("userId", "name email profileImage status")
            .sort({ "agreement.signedAt": -1, createdAt: -1 });

        const agreements = experts.map(exp => ({
            _id: exp._id,
            userId: exp.userId?._id,
            name: exp.userId?.name || exp.personalInformation?.name || exp.name || "Expert",
            email: exp.userId?.email || exp.email || "No email",
            profileImage: exp.userId?.profileImage || "",
            company: exp.agreement?.companyName || exp.professionalDetails?.company || "Not specified",
            title: exp.agreement?.jobTitle || exp.professionalDetails?.title || "Expert",
            signedAt: exp.agreement?.signedAt || null,
            signedBy: exp.agreement?.signedBy || exp.userId?.name || "",
            isSigned: Boolean(exp.agreement?.isSigned),
            agreedTerms: exp.agreement?.agreedTerms || false,
            agreementPdf: exp.agreement?.agreementPdf || null,
            signatureFile: exp.agreement?.signatureFile || null,
            expertStatus: exp.status || "Pending"
        }));

        res.status(200).json({
            success: true,
            count: agreements.length,
            agreements
        });
    } catch (error) {
        console.error("Error fetching expert agreements for admin:", error);
        res.status(500).json({ success: false, message: "Server Error" });
    }
};

// @desc    Get interview reports for the admin dashboard
// @route   GET /api/admin/reports
// @access  Private/Admin
export const getAdminReports = async (req, res) => {
    try {
        const reports = await Report.find({})
            .populate("candidateId", "name")
            .populate({
                path: "expertId",
                select: "userId",
                populate: { path: "userId", select: "name" }
            })
            .populate({
                path: "sessionId",
                select: "startTime topics categoryId",
                populate: { path: "categoryId", select: "name" }
            })
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            reports: reports.map(report => {
                const scores = report.scores || {};
                const scoreValues = [
                    scores.technical,
                    scores.communication,
                    scores.confidence,
                    scores.systemDesign,
                    scores.problemSolving
                ].filter(Number.isFinite);
                const totalScore = scoreValues.length
                    ? Math.round(scoreValues.reduce((total, score) => total + score, 0) / scoreValues.length)
                    : 0;

                return {
                    id: report._id,
                    expertName: report.expertId?.userId?.name || "Unknown Expert",
                    candidateName: report.candidateId?.name || "Unknown Candidate",
                    date: report.sessionId?.startTime || report.createdAt,
                    status: report.status,
                    scores: { total: totalScore },
                    category: report.sessionId?.categoryId?.name
                        || report.sessionId?.topics?.join(", ")
                        || "Uncategorized",
                    certificateId: report.generatedCertificateId || undefined
                };
            })
        });
    } catch (error) {
        console.error("Error fetching reports for admin:", error);
        res.status(500).json({ success: false, message: "Failed to fetch reports" });
    }
};

// @desc    Get counts for expert verification statuses (Pending, Verified, Rejected)
// @route   GET /api/admin/experts/counts
// @access  Private/Admin
export const getAdminExpertCounts = async (req, res) => {
    try {
        const [pendings, verifiedCount, rejectedCount] = await Promise.all([
            ExpertDetails.find({ status: "pending" }).populate("userId"),
            ExpertDetails.countDocuments({ status: { $in: ["Active", "approved"] } }),
            ExpertDetails.countDocuments({ status: "rejected" })
        ]);

        const pendingCount = pendings.filter(exp => 
            exp.userId && 
            isExpertProfileComplete(exp, exp.userId) && 
            (exp.verificationRequested === true || exp.verificationRequested === undefined)
        ).length;

        res.status(200).json({
            success: true,
            data: {
                pending: pendingCount,
                verified: verifiedCount,
                rejected: rejectedCount
            }
        });
    } catch (error) {
        console.error("Error fetching admin expert counts:", error);
        res.status(500).json({ success: false, message: "Server Error" });
    }
};

// @desc    Re-align & update an expert's agreement PDF (Admin action)
// @route   POST /api/admin/agreements/:expertId/realign-pdf
// @access  Private/Admin
export const realignExpertAgreementPdf = async (req, res) => {
    try {
        const { expertId } = req.params;
        let expert = await ExpertDetails.findById(expertId);
        if (!expert) {
            expert = await ExpertDetails.findOne({ userId: expertId });
        }
        if (!expert) {
            return res.status(404).json({ success: false, message: "Expert not found" });
        }

        if (!expert.agreement) {
            expert.agreement = {};
        }

        if (req.files && req.files.agreementPdf && req.files.agreementPdf[0]) {
            expert.agreement.agreementPdf = {
                url: getFileUrl(req, req.files.agreementPdf[0]),
                name: req.files.agreementPdf[0].originalname
            };
        }

        if (req.body.signedBy) expert.agreement.signedBy = req.body.signedBy;
        if (req.body.companyName) expert.agreement.companyName = req.body.companyName;
        if (req.body.jobTitle) expert.agreement.jobTitle = req.body.jobTitle;

        await expert.save({ validateBeforeSave: false });

        syncDataChange({
            type: "AGREEMENT_UPDATED",
            userId: expert.userId,
            expertId: expert._id,
            data: expert.agreement
        });

        return res.status(200).json({
            success: true,
            message: "Agreement PDF re-aligned and updated successfully",
            agreement: expert.agreement
        });
    } catch (error) {
        console.error("Error updating expert agreement PDF:", error);
        return res.status(500).json({ success: false, message: error.message || "Failed to update agreement PDF" });
    }
};
