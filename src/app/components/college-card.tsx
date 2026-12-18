import Link from "next/link";
import { College } from "../types/college.type";

interface CollegeCardProps {
  college: College;
}

export function CollegeCard({ college }: CollegeCardProps) {
    return (
        <Link
            href={`/pyq/${college.code}`}
            className="group flex flex-col overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm hover:shadow-md hover:border-blue-500/50 transition-all duration-200"
        >
            <div className="relative h-40 w-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                {
                    college.img_url
                        ?   <img
                                src={ college.img_url }
                                alt={ college.name }
                                className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                        :   <div className="h-full w-full flex items-center justify-center bg-linear-to-br from-blue-50 to-indigo-100 dark:from-gray-800 dark:to-gray-900 text-2xl font-bold text-blue-600/50 dark:text-gray-600">
                                { college.nic_name || college.code }
                            </div>
                }
            </div>

            <div className="p-5 flex flex-col flex-1 justify-between space-y-4">
                <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        {
                            college.code && (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                                    { college.code }
                                </span>
                            )
                        }
                        {
                            college.location && (
                                <span className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                    📍 { college.location }
                                </span>
                            )
                        }
                    </div>

                    <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2">
                        { college.name }
                    </h2>

                    {
                        college.nic_name && (
                            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                                { college.nic_name }
                            </p>
                        )
                    }
                </div>

                <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs font-medium text-blue-600 dark:text-gray-400">
                    <span>View Question Papers</span>
                    <span className="group-hover:translate-x-1 transition-transform">
                        →
                    </span>
                </div>
            </div>
        </Link>
    );
}

export default CollegeCard;