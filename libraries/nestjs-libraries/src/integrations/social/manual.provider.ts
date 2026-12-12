import {
  AuthTokenDetails,
  PostDetails,
  PostResponse,
  SocialProvider,
} from '@gitroom/nestjs-libraries/integrations/social/social.integrations.interface';
import { SocialAbstract } from '@gitroom/nestjs-libraries/integrations/social.abstract';
import { makeSecureId } from '@gitroom/nestjs-libraries/services/make.secure.id';
import dayjs from 'dayjs';

// A channel for posts that a person publishes by hand. It calls no platform
// API, so it needs no login and no developer app. At the scheduled time the
// post workflow marks the post as done and sends its usual notification,
// which carries the release URL: here, the preview page of the post, where
// the team copies the text and the media to the real platform.
export class ManualProvider extends SocialAbstract implements SocialProvider {
  identifier = 'manual';
  name = 'Manual';
  isBetweenSteps = false;
  scopes = [] as string[];
  editor = 'normal' as const;
  toolTip =
    'For posts you publish by hand. Postiz does not publish them: at the scheduled time it notifies your team with a link to the post preview.';

  // LinkedIn's limit, the main target of a manual channel
  maxLength() {
    return 3000;
  }

  async customFields() {
    return [
      {
        key: 'name',
        label: 'Channel name',
        validation: `/^.{2,}$/`,
        type: 'text' as const,
        hint: 'For example: Company LinkedIn page',
      },
    ];
  }

  async refreshToken(refreshToken: string): Promise<AuthTokenDetails> {
    return {
      refreshToken: '',
      expiresIn: 0,
      accessToken: '',
      id: '',
      name: '',
      picture: '',
      username: '',
    };
  }

  async generateAuthUrl() {
    const state = makeSecureId(6);
    return {
      url: state,
      codeVerifier: makeSecureId(10),
      state,
    };
  }

  async authenticate(params: {
    code: string;
    codeVerifier: string;
    refresh?: string;
  }) {
    try {
      const body = JSON.parse(Buffer.from(params.code, 'base64').toString());
      const name = String(body.name || '').trim();
      if (name.length < 2) {
        return 'Invalid channel name';
      }

      // there is no account on a platform to take the id from, and a name is
      // not unique across workspaces
      const id = 'manual-' + makeSecureId(16);

      return {
        id,
        name,
        accessToken: id,
        refreshToken: '',
        expiresIn: dayjs().add(200, 'year').unix() - dayjs().unix(),
        picture: '',
        username: name,
      };
    } catch (err) {
      return 'Invalid channel name';
    }
  }

  async post(
    id: string,
    accessToken: string,
    postDetails: PostDetails[]
  ): Promise<PostResponse[]> {
    const [firstPost] = postDetails;

    return [
      {
        id: firstPost.id,
        postId: firstPost.id,
        releaseURL: `${process.env.FRONTEND_URL}/p/${firstPost.id}?share=true`,
        status: 'completed',
      },
    ];
  }
}
