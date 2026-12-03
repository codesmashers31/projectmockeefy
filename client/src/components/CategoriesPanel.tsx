import { useState, useEffect, useMemo } from "react";
import axios from "../lib/axios";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { Search, RefreshCw, ChevronLeft, ChevronRight, Plus, FolderKanban } from "lucide-react";

// Define the Category interface
interface Category {
  _id: string;
  name: string;
  description: string;
  status: "Active" | "Inactive";
  type: string;
}

const CategoriesPanel = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // UI States (Search, Sort, Pagination)
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<keyof Category | null>(null);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  // Modal States
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCategory, setNewCategory] = useState({
    name: "",
    description: "",
  });

  const fetchCategories = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await axios.get(`/api/categories`);

      if (!Array.isArray(response.data)) {
        throw new Error("Invalid categories response");
      }
      setCategories(response.data);
      setHasLoaded(true);
    } catch (error) {
      console.error("Error fetching categories:", error);
      setLoadError("Categories could not be loaded. Check your connection and try again.");
      toast.error("Failed to load categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // --- Actions ---

  const toggleStatus = async (id: string, currentStatus: Category['status']) => {
    try {
      const newStatus = currentStatus === "Active" ? "Inactive" : "Active";
      await axios.put(`/api/categories/${id}`, { status: newStatus });

      setCategories((prev) =>
        prev.map((cat) =>
          cat._id === id ? { ...cat, status: newStatus } : cat
        )
      );
      toast.success(`Category ${newStatus === "Active" ? "activated" : "deactivated"}`);
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Failed to update status");
    }
  };

  const addCategory = async () => {
    if (!newCategory.name) {
      toast.error("Name is required");
      return;
    }

    try {
      const payload = {
        name: newCategory.name,
        description: newCategory.description,
        status: "Active",
        type: "technical" // Default type
      };

      const response = await axios.post(`/api/categories`, payload);

      setCategories([...categories, response.data]);
      setNewCategory({ name: "", description: "" });
      setShowAddModal(false);
      toast.success("Category added successfully");
    } catch (error: any) {
      console.error("Error adding category:", error);
      if (isAxiosError(error)) {
        toast.error(error.response?.data?.message || "Failed to add category");
      } else {
        toast.error("Failed to add category");
      }
    }
  };

  // --- Filtering & Sorting ---

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q)
    );
  }, [categories, search]);

  const sortedCategories = useMemo(() => {
    if (!sortField) return filteredCategories;
    const arr = [...filteredCategories];
    arr.sort((a, b) => {
      if (sortField === "name") {
        return sortOrder === "asc"
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name);
      }
      const valA = String(a[sortField] || "");
      const valB = String(b[sortField] || "");
      return sortOrder === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
    });
    return arr;
  }, [filteredCategories, sortField, sortOrder]);

  // --- Pagination ---

  const totalPages = Math.max(1, Math.ceil(sortedCategories.length / pageSize));

  // Reset page if out of bounds
  useEffect(() => {
    if (page > totalPages) setPage(1);
  }, [totalPages, page, search]);

  const paginatedCategories = useMemo(() => {
    const start = (page - 1) * pageSize;
    return sortedCategories.slice(start, start + pageSize);
  }, [sortedCategories, page, pageSize]);

  // --- Helper Components ---

  const handleSort = (field: keyof Category) => {
    if (sortField === field) {
      setSortOrder((o) => (o === "desc" ? "asc" : "desc"));
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
    setPage(1);
  };

  const SkeletonRow = () => (
    <tr className="animate-pulse border-b border-gray-100/50">
      <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-48"></div></td>
      <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-full max-w-xs"></div></td>
      <td className="px-6 py-4"><div className="h-6 bg-gray-200 rounded-full w-20"></div></td>
      <td className="px-6 py-4 text-right"><div className="h-8 bg-gray-200 rounded w-32 ml-auto"></div></td>
    </tr>
  );

  return (
    // MAIN PAGE CONTAINER - SINGLE CARD LAYOUT
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200/80 p-4 sm:p-6 lg:p-8 min-h-[calc(100vh-8rem)]">

      {/* Header with Search, Refresh and Add Action */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Category Management</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Organize and manage service categories.</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full lg:w-auto">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="relative flex-1 sm:w-64 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search categories..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0755E8]/15 focus:border-[#0755E8] transition-all"
              />
            </div>
            <button
              onClick={fetchCategories}
              className="p-2 text-slate-500 hover:text-[#0755E8] bg-slate-50 hover:bg-blue-50 rounded-xl border border-slate-200 transition-colors shrink-0 cursor-pointer"
              title="Refresh List"
            >
              <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-[#0755E8] text-white text-sm font-semibold rounded-xl hover:bg-[#0645C7] transition-colors shadow-xs shrink-0 cursor-pointer"
          >
            <Plus size={16} />
            Add Category
          </button>
        </div>
      </div>

      {loadError && hasLoaded && (
        <div role="alert" className="mb-4 flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
          <span>{loadError} Previously loaded categories are still shown.</span>
          <button type="button" onClick={fetchCategories} className="font-semibold underline" disabled={loading}>Retry</button>
        </div>
      )}

      {/* Table Container */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden min-h-[400px]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
          <thead className="bg-gray-50/50 border-b border-gray-100">
            <tr>
              <th
                onClick={() => handleSort("name")}
                className="py-4 px-6 font-medium text-gray-500 text-xs uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
              >
                Category
              </th>
              <th className="py-4 px-6 font-medium text-gray-500 text-xs uppercase tracking-wider">Description</th>
              <th className="py-4 px-6 font-medium text-gray-500 text-xs uppercase tracking-wider">Status</th>
              <th className="py-4 px-6 font-medium text-gray-500 text-xs uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && !hasLoaded ? (
              // Flicker-Free Skeleton Loading
              Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
            ) : loadError && !hasLoaded ? (
              <tr>
                <td colSpan={4} className="py-16 text-center" role="alert">
                  <p className="text-sm text-red-700">{loadError}</p>
                  <button type="button" onClick={fetchCategories} className="mt-3 font-semibold text-[#004fcb] underline">Retry</button>
                </td>
              </tr>
            ) : paginatedCategories.length > 0 ? (
              paginatedCategories.map((cat) => (
                <tr key={cat._id} className="hover:bg-gray-50/50 transition-colors group">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                        <FolderKanban size={16} />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{cat.name}</p>
                        <p className="text-xs text-gray-500 font-mono">ID: {cat._id.substring(0, 6)}...</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <p className="text-gray-600 text-sm max-w-xs truncate" title={cat.description}>{cat.description || "-"}</p>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${cat.status === "Active"
                      ? "bg-green-50 text-green-700 border-green-100"
                      : "bg-red-50 text-red-700 border-red-100"
                      }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${cat.status === "Active" ? "bg-green-500" : "bg-red-500"}`}></span>
                      {cat.status}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => toggleStatus(cat._id, cat.status)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors border ${cat.status === "Active"
                          ? "bg-white text-red-600 border-red-200 hover:bg-red-50"
                          : "bg-white text-green-600 border-green-200 hover:bg-green-50"
                          }`}
                      >
                        {cat.status === "Active" ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="py-20 text-center text-gray-500">
                  No categories found matching your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      </div>

      {/* Pagination Footer */}
      {!loading && sortedCategories.length > 0 && (
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <span className="text-sm text-gray-500">
            Showing {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, sortedCategories.length)} of {sortedCategories.length}
          </span>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className={`p-2 rounded-lg border ${page === 1 ? 'border-gray-100 text-gray-300 cursor-not-allowed' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center space-x-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
                if (p !== 1 && p !== totalPages && (p < page - 1 || p > page + 1)) {
                  if (p === page - 2 || p === page + 2) return <span key={p} className="px-1 text-gray-400">..</span>;
                  return null;
                }
                return (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-medium transition-colors ${page === p
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-600 hover:bg-gray-50'
                      }`}
                  >
                    {p}
                  </button>
                )
              })}
            </div>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className={`p-2 rounded-lg border ${page === totalPages ? 'border-gray-100 text-gray-300 cursor-not-allowed' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Add Category Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50">
              <h3 className="text-lg font-bold text-gray-900">Add New Category</h3>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Category Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Web Development"
                    value={newCategory.name}
                    onChange={(e) =>
                      setNewCategory({ ...newCategory, name: e.target.value })
                    }
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Description
                  </label>
                  <textarea
                    placeholder="Brief description of the category..."
                    value={newCategory.description}
                    onChange={(e) =>
                      setNewCategory({ ...newCategory, description: e.target.value })
                    }
                    rows={3}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all resize-none"
                  />
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200 bg-white"
              >
                Cancel
              </button>
              <button
                onClick={addCategory}
                className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
              >
                Add Category
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoriesPanel;