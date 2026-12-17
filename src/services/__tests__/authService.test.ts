import { userService } from '../userService';
import { AuthError, deleteAccount, mapBackendUser, updateProfile } from '../authService';
import { ApiError } from '../apiClient';

jest.mock('../userService', () => ({
  userService: { updateUser: jest.fn(), deleteUser: jest.fn(), login: jest.fn(), register: jest.fn() },
}));

const mockUpdateUser = userService.updateUser as jest.Mock;
const mockDeleteUser = userService.deleteUser as jest.Mock;

const changes = { firstName: 'Johnny', lastName: 'Doe', email: 'johnny@example.com', phone: '+45 12 34 56 78' };

describe('mapBackendUser', () => {
  it('maps the backend user to the app user', () => {
    expect(mapBackendUser({ userId: 1, firstName: 'John', lastName: 'Doe', email: 'john@example.com' })).toEqual({
      id: '1',
      userId: 1,
      name: 'John Doe',
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      isGuest: false,
    });
  });
});

describe('updateProfile (FR-6.2)', () => {
  beforeEach(() => mockUpdateUser.mockReset());

  it('sends only the profile fields and returns the updated user', async () => {
    mockUpdateUser.mockResolvedValue({ userId: 1, ...changes });

    const user = await updateProfile(1, changes);

    expect(mockUpdateUser).toHaveBeenCalledWith(1, changes);
    expect(user.name).toBe('Johnny Doe');
    expect(user.email).toBe('johnny@example.com');
    expect(user.phone).toBe('+45 12 34 56 78');
  });

  it('explains when the email belongs to another account', async () => {
    mockUpdateUser.mockRejectedValue(new ApiError('Email is already registered', 409));

    await expect(updateProfile(1, changes)).rejects.toThrow('That email is already used by another account.');
  });

  it('says the changes were not saved when offline', async () => {
    mockUpdateUser.mockRejectedValue(new ApiError('Network request failed', 0));

    const error = await updateProfile(1, changes).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(AuthError);
    expect((error as AuthError).message).toMatch(/No connection/);
  });
});

describe('deleteAccount (FR-6.3)', () => {
  beforeEach(() => mockDeleteUser.mockReset());

  it('deletes the user on the backend', async () => {
    mockDeleteUser.mockResolvedValue({});

    await deleteAccount(1);

    expect(mockDeleteUser).toHaveBeenCalledWith(1);
  });

  it('says the account was not deleted when offline', async () => {
    mockDeleteUser.mockRejectedValue(new ApiError('Network request failed', 0));

    await expect(deleteAccount(1)).rejects.toThrow(/not deleted/);
  });
});
