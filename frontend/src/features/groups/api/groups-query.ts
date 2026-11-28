import { baseApi } from "@/shared/api/base-api";
import type { Group, GroupTag, Invitation, Member } from "../types";
import { groupPath } from "./groups-api";

export const groupsQuery = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getGroups: build.query<Group[], void>({
      query: () => "/projects",
    }),
    getGroupMembers: build.query<Member[], string>({
      query: (id) => `${groupPath(id)}/members`,
      providesTags: (_data, _error, id) => [{ type: "GroupDetails", id }],
    }),
    getGroupTags: build.query<GroupTag[], string>({
      query: (id) => `${groupPath(id)}/tags`,
      providesTags: (_data, _error, id) => [{ type: "GroupDetails", id }],
    }),
    getGroupInvitations: build.query<Invitation[], string>({
      query: (id) => `${groupPath(id)}/invitations`,
      providesTags: (_data, _error, id) => [{ type: "GroupDetails", id }],
    }),
  }),
});

export const {
  useGetGroupsQuery,
  useGetGroupMembersQuery,
  useGetGroupTagsQuery,
  useGetGroupInvitationsQuery,
} = groupsQuery;
