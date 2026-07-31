import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "./client";
import type { User } from "./types";



export function getMe(): Promise <User> {
    return apiFetch<User>('/me')
}

export function useMe(){
    return useQuery({
        queryKey: ['me'],
        queryFn: getMe,
        staleTime: Infinity,
        retry: false,
    })
}