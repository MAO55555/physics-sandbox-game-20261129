// Goal condition evaluation, win/loss state resolution, and star rating calculations
export class GoalEvaluator {
  /**
   * @param {Object} level Level specification
   * @param {Object} levelState Runtime state returned by level.setup()
   */
  constructor(level, levelState = {}) {
    this.level = level;
    this.vehicle = levelState.vehicle || null;
    this.targetBodies = levelState.targetBodies || [];
    this.status = 'playing'; // 'playing' | 'won' | 'lost'
    this.elapsedTime = 0;
    this.dwellTime = 0; // Time vehicle spent in goal area
    this.stars = 0;
    this.failReason = '';
  }

  update(dt, budgetUsed) {
    if (this.status !== 'playing') return this.status;
    this.elapsedTime += dt;

    const goal = this.level.goal;

    if (goal.type === 'sandbox') {
      return 'playing';
    }

    if (goal.type === 'cart_reach') {
      if (!this.vehicle) {
        // Look for any active player vehicle body
        return 'playing';
      }

      // Check if vehicle fell into the abyss
      if (this.vehicle.pos.y > 660 || this.vehicle.pos.x < -100 || this.vehicle.pos.x > 1400) {
        this.status = 'lost';
        this.failReason = 'The vehicle plummeted into the canyon abyss!';
        return this.status;
      }

      // Check if vehicle reached the goal zone
      const inX = Math.abs(this.vehicle.pos.x - goal.targetX) <= goal.width * 0.5 + 20;
      const inY = Math.abs(this.vehicle.pos.y - goal.targetY) <= goal.height * 0.5 + 30;

      if (inX && inY) {
        this.dwellTime += dt;
        if (this.dwellTime >= 0.8) {
          this.status = 'won';
          this.calculateStars(budgetUsed);
          return this.status;
        }
      } else {
        this.dwellTime = Math.max(0, this.dwellTime - dt * 0.5);
      }

      // Timeout failure
      if (this.elapsedTime > 25) {
        this.status = 'lost';
        this.failReason = 'Time expired before reaching the destination flag!';
        return this.status;
      }
    } else if (goal.type === 'topple_height') {
      // Find highest active body among target bodies
      let highestY = Infinity;
      let activeCount = 0;

      for (let i = 0; i < this.targetBodies.length; i += 1) {
        const b = this.targetBodies[i];
        if (!b.destroyed && !b.shattered) {
          activeCount += 1;
          const top = b.pos.y - (b.shape.halfHeight || b.shape.radius || 20);
          if (top < highestY) highestY = top;
        }
      }

      // If highest point fell below target line
      if (highestY >= goal.targetY || activeCount <= 2) {
        this.dwellTime += dt;
        if (this.dwellTime >= 1.2) {
          this.status = 'won';
          this.calculateStars(budgetUsed);
          return this.status;
        }
      } else {
        this.dwellTime = 0;
      }

      if (this.elapsedTime > 18) {
        this.status = 'lost';
        this.failReason = 'Tower remained standing above the demolition target line!';
        return this.status;
      }
    }

    return 'playing';
  }

  calculateStars(budgetUsed) {
    const starCriteria = this.level.stars;
    if (!starCriteria) {
      this.stars = 3;
      return;
    }

    if (budgetUsed <= starCriteria.three) {
      this.stars = 3;
    } else if (budgetUsed <= starCriteria.two) {
      this.stars = 2;
    } else {
      this.stars = 1;
    }
  }
}
