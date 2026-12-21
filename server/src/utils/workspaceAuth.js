import CollaborationRequest from '../models/CollaborationRequest.js';
import CollaborationRoom from '../models/CollaborationRoom.js';
import CollaborationRoomMember from '../models/CollaborationRoomMember.js';

export async function resolveWorkspaceAccess(workspaceId, userId) {
  const reqDoc = await CollaborationRequest.findById(workspaceId).lean();
  if (reqDoc) {
    if (reqDoc.status !== 'ACCEPTED') {
      return { errorStatus: 403, errorMessage: 'Workspace not active' };
    }
    if (reqDoc.senderId !== userId && reqDoc.receiverId !== userId) {
      return { errorStatus: 403, errorMessage: 'Not authorized' };
    }
    return {
      kind: 'request',
      workspace: reqDoc,
      memberIds: [reqDoc.senderId, reqDoc.receiverId],
    };
  }

  const roomDoc = await CollaborationRoom.findById(workspaceId).lean();
  if (!roomDoc) {
    return { errorStatus: 404, errorMessage: 'Workspace not found' };
  }

  const members = await CollaborationRoomMember.find({ roomId: workspaceId }).lean();
  const memberIds = members.map((m) => m.userId);
  if (roomDoc.creatorId !== userId && !memberIds.includes(userId)) {
    return { errorStatus: 403, errorMessage: 'Not authorized' };
  }

  return {
    kind: 'room',
    workspace: roomDoc,
    members,
    memberIds: [...new Set([roomDoc.creatorId, ...memberIds])],
  };
}
